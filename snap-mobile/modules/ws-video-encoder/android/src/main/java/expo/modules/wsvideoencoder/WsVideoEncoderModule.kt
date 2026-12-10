package expo.modules.wsvideoencoder

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.media.MediaCodec
import android.media.MediaExtractor
import android.net.Uri
import java.io.FileOutputStream
import java.nio.ByteBuffer
import java.nio.ByteOrder
import android.media.MediaCodecInfo
import android.media.MediaFormat
import android.media.MediaMuxer
import android.os.Build
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File

/* PNG 장면들 → MP4(H.264). 장면 시간은 번호대로 정확히(1/fps) 기록해 길이가 맞게 나옴. */
class WsVideoEncoderModule : Module() {
  private val sessions = HashMap<Int, Session>()
  private val readers = HashMap<Int, Reader>()
  private var lastId = 0
  private fun clean(s: String) = if (s.startsWith("file://")) Uri.parse(s).path ?: s.removePrefix("file://") else s

  override fun definition() = ModuleDefinition {
    Name("WsVideoEncoder")

    AsyncFunction("encode") { options: Map<String, Any> ->
      val folder = clean(options["folder"] as String)
      val output = clean(options["output"] as String)
      val fps = (options["fps"] as Number).toInt()
      val width = (options["width"] as Number).toInt()
      val height = (options["height"] as Number).toInt()
      val bitrate = (options["bitrate"] as? Number)?.toInt() ?: 6_000_000
      @Suppress("UNCHECKED_CAST")
      val au = options["audio"] as? Map<String, Any>
      val aSrc = (au?.get("src") as? String)?.let { clean(it) }
      val aStart = (au?.get("start") as? Number)?.toDouble() ?: 0.0
      encode(folder, output, fps, width, height, bitrate, aSrc, aStart)
      output
    }

    AsyncFunction("begin") { options: Map<String, Any> ->
      val output = clean(options["output"] as String)
      val fps = (options["fps"] as Number).toInt()
      val width = (options["width"] as Number).toInt()
      val height = (options["height"] as Number).toInt()
      val bitrate = (options["bitrate"] as? Number)?.toInt() ?: 6_000_000
      @Suppress("UNCHECKED_CAST")
      val au = options["audio"] as? Map<String, Any>
      val aSrc = (au?.get("src") as? String)?.let { clean(it) }
      val aStart = (au?.get("start") as? Number)?.toDouble() ?: 0.0
      val id = ++lastId
      sessions[id] = Session(output, fps, width, height, bitrate, aSrc, aStart)
      id
    }
    AsyncFunction("add") { id: Int, paths: List<String> ->
      val se = sessions[id] ?: throw IllegalStateException("no session")
      try { for (p in paths) se.add(clean(p), true) } catch (e: Exception) { sessions.remove(id); se.close(); throw e }
      se.n
    }
    AsyncFunction("finish") { id: Int ->
      val se = sessions.remove(id) ?: throw IllegalStateException("no session")
      se.finish()
      se.output
    }
    AsyncFunction("cancel") { id: Int ->
      sessions.remove(id)?.close()
      true
    }

    AsyncFunction("vinfo") { src: String -> info(clean(src)) }
    AsyncFunction("vopen") { src: String, maxSide: Int ->
      val id = ++lastId
      readers[id] = Reader(clean(src), maxSide)
      id
    }
    AsyncFunction("vframes") { id: Int, times: List<Double>, dir: String ->
      val r = readers[id] ?: throw IllegalStateException("no reader")
      r.frames(times, clean(dir))
    }
    AsyncFunction("vclose") { id: Int ->
      readers.remove(id)?.close()
      true
    }

    AsyncFunction("audioAac") { options: Map<String, Any> ->
      val src = clean(options["src"] as String)
      val output = clean(options["output"] as String)
      val maxSec = (options["maxSec"] as? Number)?.toDouble() ?: 0.0
      audioAac(src, output, maxSec)
      output
    }
  }

  private fun extractor(src: String): MediaExtractor {
    val ex = MediaExtractor()
    if (src.startsWith("content://")) ex.setDataSource(appContext.reactContext!!, Uri.parse(src), null) else ex.setDataSource(src)
    return ex
  }
  private fun audioTrack(ex: MediaExtractor): Int {
    for (i in 0 until ex.trackCount) if ((ex.getTrackFormat(i).getString(MediaFormat.KEY_MIME) ?: "").startsWith("audio/")) return i
    return -1
  }

  private fun info(src: String): Map<String, Any> {
    val ex = extractor(src)
    try {
      var vt = -1
      for (i in 0 until ex.trackCount) if ((ex.getTrackFormat(i).getString(MediaFormat.KEY_MIME) ?: "").startsWith("video/")) { vt = i; break }
      if (vt < 0) throw IllegalStateException("novideo")
      val f = ex.getTrackFormat(vt)
      var w = f.getInteger(MediaFormat.KEY_WIDTH); var h = f.getInteger(MediaFormat.KEY_HEIGHT)
      val rot = if (f.containsKey(MediaFormat.KEY_ROTATION)) f.getInteger(MediaFormat.KEY_ROTATION) else rotationOf(src)
      if (rot == 90 || rot == 270) { val t = w; w = h; h = t }
      var dur = if (f.containsKey(MediaFormat.KEY_DURATION)) f.getLong(MediaFormat.KEY_DURATION) / 1e6 else 0.0
      if (dur <= 0) dur = 0.0
      return mapOf("dur" to dur, "w" to w, "h" to h, "rot" to rot, "audio" to (audioTrack(ex) >= 0))
    } finally { ex.release() }
  }
  private fun rotationOf(src: String): Int {
    return try {
      val m = android.media.MediaMetadataRetriever()
      if (src.startsWith("content://")) m.setDataSource(appContext.reactContext!!, Uri.parse(src)) else m.setDataSource(src)
      val r = m.extractMetadata(android.media.MediaMetadataRetriever.METADATA_KEY_VIDEO_ROTATION)?.toIntOrNull() ?: 0
      m.release(); r
    } catch (e: Exception) { 0 }
  }

  /* 영상 장면을 시간 순서대로 풀어 JPEG로(회전 반영, 긴 변 maxSide 이하). 정확한 장면 시간 기준. */
  inner class Reader(val src: String, val maxSide: Int) {
    var ex: MediaExtractor = extractor(src)
    var dec: MediaCodec
    var vt = -1
    var rot = 0
    var curPts = -1L
    var inDone = false
    var outDone = false
    var lastPath: String? = null
    var seq = 0
    val info = MediaCodec.BufferInfo()
    var full = false
    var bt709 = true
    init {
      for (i in 0 until ex.trackCount) if ((ex.getTrackFormat(i).getString(MediaFormat.KEY_MIME) ?: "").startsWith("video/")) { vt = i; break }
      if (vt < 0) { ex.release(); throw IllegalStateException("novideo") }
      ex.selectTrack(vt)
      val f = ex.getTrackFormat(vt)
      rot = if (f.containsKey(MediaFormat.KEY_ROTATION)) f.getInteger(MediaFormat.KEY_ROTATION) else rotationOf(src)
      f.setInteger(MediaFormat.KEY_COLOR_FORMAT, MediaCodecInfo.CodecCapabilities.COLOR_FormatYUV420Flexible)
      if (Build.VERSION.SDK_INT >= 24) {
        if (f.containsKey(MediaFormat.KEY_COLOR_RANGE)) full = f.getInteger(MediaFormat.KEY_COLOR_RANGE) == MediaFormat.COLOR_RANGE_FULL
        if (f.containsKey(MediaFormat.KEY_COLOR_STANDARD)) bt709 = f.getInteger(MediaFormat.KEY_COLOR_STANDARD) == MediaFormat.COLOR_STANDARD_BT709
        else bt709 = f.getInteger(MediaFormat.KEY_HEIGHT) >= 720 || f.getInteger(MediaFormat.KEY_WIDTH) >= 1280
      }
      dec = MediaCodec.createDecoderByType(f.getString(MediaFormat.KEY_MIME)!!)
      dec.configure(f, null, null, 0)
      dec.start()
    }
    private fun seekTo(us: Long) {
      ex.seekTo(us, MediaExtractor.SEEK_TO_PREVIOUS_SYNC)
      dec.flush()
      inDone = false; outDone = false; curPts = -1L; lastPath = null
    }
    fun frames(times: List<Double>, dir: String): List<String> {
      File(dir).mkdirs()
      val out = ArrayList<String>()
      if (times.isEmpty()) return out
      val first = (times[0] * 1_000_000).toLong()
      if (curPts < 0 || first < curPts - 20_000 || first > curPts + 3_000_000) seekTo(first)
      val tol = 17_000L
      var k = 0
      // 이미 가진 장면으로 채울 수 있는 앞부분
      while (k < times.size && lastPath != null && (times[k] * 1_000_000).toLong() <= curPts + tol) { out.add(lastPath!!); k++ }
      var guard = 0
      while (k < times.size && guard++ < 100_000) {
        if (!inDone) {
          val i = dec.dequeueInputBuffer(5_000)
          if (i >= 0) {
            val b = dec.getInputBuffer(i)!!
            val n = ex.readSampleData(b, 0)
            if (n < 0) { dec.queueInputBuffer(i, 0, 0, 0, MediaCodec.BUFFER_FLAG_END_OF_STREAM); inDone = true }
            else { dec.queueInputBuffer(i, 0, n, ex.sampleTime, 0); ex.advance() }
          }
        }
        if (outDone) { // 영상 끝: 남은 시간은 마지막 장면
          while (k < times.size) { out.add(lastPath ?: ""); k++ }
          break
        }
        val o = dec.dequeueOutputBuffer(info, 5_000)
        if (o < 0) continue
        val pts = info.presentationTimeUs
        val eos = info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0
        if (info.size > 0) {
          val tNext = (times[k] * 1_000_000).toLong()
          if (pts + tol >= tNext) {
            val img = try { dec.getOutputImage(o) } catch (e: Exception) { null }
            if (img != null) {
              val path = dir + "/v" + (++seq) + "_" + pts + ".jpg"
              try { writeJpeg(img, path); lastPath = path } finally { img.close() }
            }
            curPts = pts
            while (k < times.size && (times[k] * 1_000_000).toLong() <= pts + tol) { out.add(lastPath ?: ""); k++ }
          } else curPts = pts
        }
        dec.releaseOutputBuffer(o, false)
        if (eos) outDone = true
      }
      return out
    }
    private fun writeJpeg(img: android.media.Image, path: String) {
      val cr = img.cropRect
      val W = cr.width(); val H = cr.height(); val ox = cr.left; val oy = cr.top
      val dW = if (rot == 90 || rot == 270) H else W
      val dH = if (rot == 90 || rot == 270) W else H
      val sc = minOf(1.0, maxSide.toDouble() / maxOf(dW, dH))
      val ow = maxOf(2, Math.round(dW * sc).toInt()); val oh = maxOf(2, Math.round(dH * sc).toInt())
      val planes = img.planes
      val yB = planes[0].buffer; val yRs = planes[0].rowStride; val yPs = planes[0].pixelStride
      val uB = planes[1].buffer; val uRs = planes[1].rowStride; val uPs = planes[1].pixelStride
      val vB = planes[2].buffer; val vRs = planes[2].rowStride; val vPs = planes[2].pixelStride
      val px = IntArray(ow * oh)
      val dxs = IntArray(ow) { minOf(dW - 1, (it * dW / ow)) }
      // 색 변환 계수 (x1024)
      val ky = if (full) 1024 else 1192
      val y0 = if (full) 0 else 16
      val crv = if (bt709) (if (full) 1612 else 1836) else (if (full) 1436 else 1634)
      val cgu = if (bt709) (if (full) 192 else 218) else (if (full) 352 else 401)
      val cgv = if (bt709) (if (full) 479 else 546) else (if (full) 731 else 832)
      val cbu = if (bt709) (if (full) 1900 else 2163) else (if (full) 1815 else 2066)
      for (oyy in 0 until oh) {
        val dy = minOf(dH - 1, oyy * dH / oh)
        val row = oyy * ow
        for (oxx in 0 until ow) {
          val dx = dxs[oxx]
          val sx: Int; val sy: Int
          when (rot) {
            90 -> { sx = dy; sy = H - 1 - dx }
            180 -> { sx = W - 1 - dx; sy = H - 1 - dy }
            270 -> { sx = W - 1 - dy; sy = dx }
            else -> { sx = dx; sy = dy }
          }
          val X = sx + ox; val Y = sy + oy
          val yy = ((yB.get(Y * yRs + X * yPs).toInt() and 0xff) - y0) * ky
          val u = (uB.get((Y shr 1) * uRs + (X shr 1) * uPs).toInt() and 0xff) - 128
          val v = (vB.get((Y shr 1) * vRs + (X shr 1) * vPs).toInt() and 0xff) - 128
          var r = (yy + crv * v + 512) shr 10
          var g = (yy - cgu * u - cgv * v + 512) shr 10
          var b = (yy + cbu * u + 512) shr 10
          if (r < 0) r = 0 else if (r > 255) r = 255
          if (g < 0) g = 0 else if (g > 255) g = 255
          if (b < 0) b = 0 else if (b > 255) b = 255
          px[row + oxx] = (0xff shl 24) or (r shl 16) or (g shl 8) or b
        }
      }
      val bmp = Bitmap.createBitmap(px, ow, oh, Bitmap.Config.ARGB_8888)
      FileOutputStream(path).use { bmp.compress(Bitmap.CompressFormat.JPEG, 88, it) }
      bmp.recycle()
    }
    fun close() {
      try { dec.stop() } catch (e: Exception) {}
      try { dec.release() } catch (e: Exception) {}
      try { ex.release() } catch (e: Exception) {}
    }
  }

  /* 한 편 인코딩 세션: 장면을 한 장씩 넣고(begin → add … → finish) 끝에 원본 소리를 그대로 붙임 */
  inner class Session(val output: String, val fps: Int, val w: Int, val h: Int, bitrate: Int, aSrc: String?, val aStart: Double) {
    val codec: MediaCodec
    val muxer: MediaMuxer
    var track = -1
    var muxing = false
    var aex: MediaExtractor? = null
    var aTrackSrc = -1
    var aTrack = -1
    val info = MediaCodec.BufferInfo()
    var done = false
    var n = 0
    val px = IntArray(w * h)
    val opts = BitmapFactory.Options().apply { inPreferredConfig = Bitmap.Config.ARGB_8888 }
    init {
      File(output).delete()
      val format = MediaFormat.createVideoFormat(MediaFormat.MIMETYPE_VIDEO_AVC, w, h).apply {
        setInteger(MediaFormat.KEY_COLOR_FORMAT, MediaCodecInfo.CodecCapabilities.COLOR_FormatYUV420Flexible)
        setInteger(MediaFormat.KEY_BIT_RATE, bitrate)
        setInteger(MediaFormat.KEY_FRAME_RATE, fps)
        setInteger(MediaFormat.KEY_I_FRAME_INTERVAL, 1)
        if (Build.VERSION.SDK_INT >= 24) {
          setInteger(MediaFormat.KEY_COLOR_STANDARD, MediaFormat.COLOR_STANDARD_BT709)
          setInteger(MediaFormat.KEY_COLOR_RANGE, MediaFormat.COLOR_RANGE_LIMITED)
          setInteger(MediaFormat.KEY_COLOR_TRANSFER, MediaFormat.COLOR_TRANSFER_SDR_VIDEO)
        }
      }
      codec = MediaCodec.createEncoderByType(MediaFormat.MIMETYPE_VIDEO_AVC)
      codec.configure(format, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE)
      codec.start()
      muxer = MediaMuxer(output, MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4)
      if (aSrc != null) {
        try { val e = extractor(aSrc); val t = audioTrack(e); if (t >= 0) { e.selectTrack(t); aex = e; aTrackSrc = t } else e.release() } catch (e: Exception) { aex = null }
      }
    }
    fun drain(timeoutUs: Long) {
      while (true) {
        val o = codec.dequeueOutputBuffer(info, timeoutUs)
        if (o == MediaCodec.INFO_TRY_AGAIN_LATER) return
        if (o == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) {
          track = muxer.addTrack(codec.outputFormat)
          val ax = aex
          if (ax != null) { try { aTrack = muxer.addTrack(ax.getTrackFormat(aTrackSrc)) } catch (e: Exception) { aTrack = -1 } }
          muxer.start(); muxing = true; continue
        }
        if (o < 0) continue
        val buf = codec.getOutputBuffer(o)
        if (info.flags and MediaCodec.BUFFER_FLAG_CODEC_CONFIG != 0) info.size = 0
        if (info.size > 0 && muxing && buf != null) {
          buf.position(info.offset); buf.limit(info.offset + info.size)
          muxer.writeSampleData(track, buf, info)
        }
        codec.releaseOutputBuffer(o, false)
        if (info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0) { done = true; return }
      }
    }
    fun add(path: String, del: Boolean) {
      var bmp = BitmapFactory.decodeFile(path, opts) ?: throw IllegalStateException("Bad frame $path")
      if (del) File(path).delete()
      if (bmp.width != w || bmp.height != h) { val s = Bitmap.createScaledBitmap(bmp, w, h, true); bmp.recycle(); bmp = s }
      bmp.getPixels(px, 0, w, 0, 0, w, h)
      bmp.recycle()
      var idx = codec.dequeueInputBuffer(10_000)
      while (idx < 0) { drain(0); idx = codec.dequeueInputBuffer(10_000) }
      val img = codec.getInputImage(idx) ?: throw IllegalStateException("No input image")
      fillYuv(img, px, w, h)
      codec.queueInputBuffer(idx, 0, w * h * 3 / 2, n * 1_000_000L / fps, 0)
      n++
      drain(0)
    }
    fun finish() {
      try {
        var idx = codec.dequeueInputBuffer(10_000)
        while (idx < 0) { drain(0); idx = codec.dequeueInputBuffer(10_000) }
        codec.queueInputBuffer(idx, 0, 0, n * 1_000_000L / fps, MediaCodec.BUFFER_FLAG_END_OF_STREAM)
        var guard = 0
        while (!done && guard++ < 2000) drain(10_000)
        val ax = aex
        if (ax != null && muxing && aTrack >= 0) {
          val startUs = (aStart * 1_000_000).toLong()
          val endUs = startUs + n * 1_000_000L / fps
          val buf = ByteBuffer.allocateDirect(1 shl 20)
          val ai = MediaCodec.BufferInfo()
          ax.seekTo(startUs, MediaExtractor.SEEK_TO_PREVIOUS_SYNC)
          while (true) {
            val sz = ax.readSampleData(buf, 0)
            if (sz < 0) break
            val t = ax.sampleTime
            if (t >= endUs) break
            if (t >= startUs) {
              ai.set(0, sz, t - startUs, MediaCodec.BUFFER_FLAG_KEY_FRAME)
              muxer.writeSampleData(aTrack, buf, ai)
            }
            ax.advance()
          }
        }
      } finally { close() }
      if (!muxing) throw IllegalStateException("Encoder produced no output")
    }
    fun close() {
      try { aex?.release() } catch (e: Exception) {}
      aex = null
      try { codec.stop() } catch (e: Exception) {}
      try { codec.release() } catch (e: Exception) {}
      try { if (muxing) muxer.stop() } catch (e: Exception) {}
      try { muxer.release() } catch (e: Exception) {}
    }
  }

  private fun encode(folder: String, output: String, fps: Int, w: Int, h: Int, bitrate: Int, aSrc: String?, aStart: Double) {
    val frames = File(folder).listFiles { f -> f.name.endsWith(".png") || f.name.endsWith(".jpg") }?.sortedBy { it.name } ?: emptyList()
    if (frames.isEmpty()) throw IllegalStateException("No frames in $folder")
    val se = Session(output, fps, w, h, bitrate, aSrc, aStart)
    try { for (f in frames) se.add(f.path, false) } catch (e: Exception) { se.close(); throw e }
    se.finish()
  }

  /* 영상 소리 → 16kHz 한 채널 AAC(ADTS 머리 붙임) — AI가 들을 작은 소리 파일 */
  private fun audioAac(src: String, output: String, maxSec: Double) {
    val ex = extractor(src)
    val ti = audioTrack(ex)
    if (ti < 0) { ex.release(); throw IllegalStateException("noaudio") }
    ex.selectTrack(ti)
    val inFmt = ex.getTrackFormat(ti)
    val dec = MediaCodec.createDecoderByType(inFmt.getString(MediaFormat.KEY_MIME)!!)
    dec.configure(inFmt, null, null, 0); dec.start()
    val SR = 16000
    val ef = MediaFormat.createAudioFormat(MediaFormat.MIMETYPE_AUDIO_AAC, SR, 1).apply {
      setInteger(MediaFormat.KEY_AAC_PROFILE, MediaCodecInfo.CodecProfileLevel.AACObjectLC)
      setInteger(MediaFormat.KEY_BIT_RATE, 32000)
      setInteger(MediaFormat.KEY_MAX_INPUT_SIZE, 16384)
    }
    val enc = MediaCodec.createEncoderByType(MediaFormat.MIMETYPE_AUDIO_AAC)
    enc.configure(ef, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE); enc.start()
    File(output).delete()
    val fo = FileOutputStream(output)
    val maxUs = if (maxSec > 0) (maxSec * 1_000_000).toLong() else Long.MAX_VALUE
    var inDone = false; var decDone = false; var encInDone = false; var encDone = false
    var srcRate = inFmt.getInteger(MediaFormat.KEY_SAMPLE_RATE); var srcCh = inFmt.getInteger(MediaFormat.KEY_CHANNEL_COUNT)
    val pend = ShortArray(1 shl 16); var pn = 0
    var pos = 0.0; var acc = 0.0; var cnt = 0
    var outSamples = 0L
    val info = MediaCodec.BufferInfo(); val einfo = MediaCodec.BufferInfo()
    fun adts(len: Int): ByteArray {
      val pl = len + 7; val prof = 2; val fi = 8; val ch = 1
      return byteArrayOf(0xFF.toByte(), 0xF1.toByte(), (((prof - 1) shl 6) + (fi shl 2) + (ch shr 2)).toByte(),
        (((ch and 3) shl 6) + (pl shr 11)).toByte(), ((pl and 0x7FF) shr 3).toByte(), (((pl and 7) shl 5) + 0x1F).toByte(), 0xFC.toByte())
    }
    fun drainEnc(t: Long) {
      while (true) {
        val o = enc.dequeueOutputBuffer(einfo, t)
        if (o < 0) { if (o == MediaCodec.INFO_TRY_AGAIN_LATER) return else continue }
        val b = enc.getOutputBuffer(o)
        if (einfo.flags and MediaCodec.BUFFER_FLAG_CODEC_CONFIG == 0 && einfo.size > 0 && b != null) {
          val arr = ByteArray(einfo.size); b.position(einfo.offset); b.get(arr, 0, einfo.size)
          fo.write(adts(einfo.size)); fo.write(arr)
        }
        enc.releaseOutputBuffer(o, false)
        if (einfo.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0) { encDone = true; return }
      }
    }
    fun feedEnc(final: Boolean) {
      while (pn >= 1024 || (final && !encInDone)) {
        val i = enc.dequeueInputBuffer(5_000)
        if (i < 0) { drainEnc(0); continue }
        val b = enc.getInputBuffer(i)!!; b.clear()
        val n = minOf(pn, b.capacity() / 2, 2048)
        if (n == 0 && final) {
          enc.queueInputBuffer(i, 0, 0, outSamples * 1_000_000L / SR, MediaCodec.BUFFER_FLAG_END_OF_STREAM); encInDone = true; break
        }
        val sb = b.order(ByteOrder.LITTLE_ENDIAN).asShortBuffer(); sb.put(pend, 0, n)
        enc.queueInputBuffer(i, 0, n * 2, outSamples * 1_000_000L / SR, 0)
        outSamples += n
        System.arraycopy(pend, n, pend, 0, pn - n); pn -= n
        drainEnc(0)
      }
    }
    try {
      var guard = 0
      while (!decDone && guard++ < 10_000_000) {
        if (!inDone) {
          val i = dec.dequeueInputBuffer(5_000)
          if (i >= 0) {
            val b = dec.getInputBuffer(i)!!
            val n = ex.readSampleData(b, 0)
            if (n < 0 || ex.sampleTime > maxUs) { dec.queueInputBuffer(i, 0, 0, 0, MediaCodec.BUFFER_FLAG_END_OF_STREAM); inDone = true }
            else { dec.queueInputBuffer(i, 0, n, ex.sampleTime, 0); ex.advance() }
          }
        }
        val o = dec.dequeueOutputBuffer(info, 5_000)
        if (o == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) {
          val f = dec.outputFormat; srcRate = f.getInteger(MediaFormat.KEY_SAMPLE_RATE); srcCh = f.getInteger(MediaFormat.KEY_CHANNEL_COUNT); continue
        }
        if (o < 0) continue
        val b = dec.getOutputBuffer(o)
        if (b != null && info.size > 0) {
          b.position(info.offset); b.limit(info.offset + info.size)
          val sb = b.order(ByteOrder.LITTLE_ENDIAN).asShortBuffer()
          val frames = sb.remaining() / maxOf(1, srcCh)
          val ratio = srcRate.toDouble() / SR
          for (k in 0 until frames) {
            var m = 0
            for (c in 0 until srcCh) m += sb.get(k * srcCh + c).toInt()
            acc += m.toDouble() / srcCh; cnt++; pos += 1.0
            if (pos >= ratio) {
              if (pn >= pend.size) feedEnc(false)
              pend[pn++] = (acc / cnt).toInt().coerceIn(-32768, 32767).toShort(); acc = 0.0; cnt = 0; pos -= ratio
            }
          }
          if (pn >= 1024) feedEnc(false)
        }
        dec.releaseOutputBuffer(o, false)
        if (info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0) decDone = true
      }
      feedEnc(true)
      var g2 = 0
      while (!encDone && g2++ < 2000) drainEnc(10_000)
    } finally {
      try { dec.stop() } catch (e: Exception) {}; dec.release()
      try { enc.stop() } catch (e: Exception) {}; enc.release()
      ex.release(); fo.close()
    }
  }

  /* RGB → YUV 4:2:0 (BT.709, TV 범위). 기기마다 다른 줄 간격·칸 간격을 그대로 따름. */
  private fun fillYuv(img: android.media.Image, px: IntArray, w: Int, h: Int) {
    val planes = img.planes
    val yB = planes[0].buffer; val yRs = planes[0].rowStride; val yPs = planes[0].pixelStride
    val uB = planes[1].buffer; val uRs = planes[1].rowStride; val uPs = planes[1].pixelStride
    val vB = planes[2].buffer; val vRs = planes[2].rowStride; val vPs = planes[2].pixelStride
    for (y in 0 until h) {
      val row = y * w
      val yo = y * yRs
      for (x in 0 until w) {
        val c = px[row + x]
        val r = (c shr 16) and 0xff; val g = (c shr 8) and 0xff; val b = c and 0xff
        yB.put(yo + x * yPs, (((47 * r + 158 * g + 16 * b + 128) shr 8) + 16).toByte())
      }
      if (y and 1 == 0) {
        val cy = y shr 1
        var x = 0
        while (x < w) {
          // 2x2 평균
          var r = 0; var g = 0; var b = 0
          for (dy in 0..1) for (dx in 0..1) {
            val yy = minOf(y + dy, h - 1); val xx = minOf(x + dx, w - 1)
            val c = px[yy * w + xx]
            r += (c shr 16) and 0xff; g += (c shr 8) and 0xff; b += c and 0xff
          }
          r = r shr 2; g = g shr 2; b = b shr 2
          val cx = x shr 1
          uB.put(cy * uRs + cx * uPs, (((-26 * r - 87 * g + 112 * b + 128) shr 8) + 128).toByte())
          vB.put(cy * vRs + cx * vPs, (((112 * r - 102 * g - 10 * b + 128) shr 8) + 128).toByte())
          x += 2
        }
      }
    }
  }
}
