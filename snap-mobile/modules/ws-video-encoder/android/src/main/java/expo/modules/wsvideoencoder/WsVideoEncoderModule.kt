package expo.modules.wsvideoencoder

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.media.MediaCodec
import android.media.MediaCodecInfo
import android.media.MediaFormat
import android.media.MediaMuxer
import android.os.Build
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File

/* PNG 장면들 → MP4(H.264). 장면 시간은 번호대로 정확히(1/fps) 기록해 길이가 맞게 나옴. */
class WsVideoEncoderModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("WsVideoEncoder")

    AsyncFunction("encode") { options: Map<String, Any> ->
      fun clean(s: String) = if (s.startsWith("file://")) android.net.Uri.parse(s).path ?: s.removePrefix("file://") else s
      val folder = clean(options["folder"] as String)
      val output = clean(options["output"] as String)
      val fps = (options["fps"] as Number).toInt()
      val width = (options["width"] as Number).toInt()
      val height = (options["height"] as Number).toInt()
      val bitrate = (options["bitrate"] as? Number)?.toInt() ?: 6_000_000
      encode(folder, output, fps, width, height, bitrate)
      output
    }
  }

  private fun encode(folder: String, output: String, fps: Int, w: Int, h: Int, bitrate: Int) {
    val frames = File(folder).listFiles { f -> f.name.endsWith(".png") }?.sortedBy { it.name } ?: emptyList()
    if (frames.isEmpty()) throw IllegalStateException("No frames in $folder")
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
    val codec = MediaCodec.createEncoderByType(MediaFormat.MIMETYPE_VIDEO_AVC)
    codec.configure(format, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE)
    codec.start()
    val muxer = MediaMuxer(output, MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4)
    var track = -1
    var muxing = false
    val info = MediaCodec.BufferInfo()
    var done = false

    fun drain(timeoutUs: Long) {
      while (true) {
        val o = codec.dequeueOutputBuffer(info, timeoutUs)
        if (o == MediaCodec.INFO_TRY_AGAIN_LATER) return
        if (o == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) {
          track = muxer.addTrack(codec.outputFormat); muxer.start(); muxing = true; continue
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

    val px = IntArray(w * h)
    val frameSize = w * h * 3 / 2
    val opts = BitmapFactory.Options().apply { inPreferredConfig = Bitmap.Config.ARGB_8888 }
    try {
      for ((i, f) in frames.withIndex()) {
        var bmp = BitmapFactory.decodeFile(f.path, opts) ?: throw IllegalStateException("Bad frame ${f.name}")
        if (bmp.width != w || bmp.height != h) { val s = Bitmap.createScaledBitmap(bmp, w, h, true); bmp.recycle(); bmp = s }
        bmp.getPixels(px, 0, w, 0, 0, w, h)
        bmp.recycle()
        var idx = codec.dequeueInputBuffer(10_000)
        while (idx < 0) { drain(0); idx = codec.dequeueInputBuffer(10_000) }
        val img = codec.getInputImage(idx) ?: throw IllegalStateException("No input image")
        fillYuv(img, px, w, h)
        codec.queueInputBuffer(idx, 0, frameSize, i * 1_000_000L / fps, 0)
        drain(0)
      }
      var idx = codec.dequeueInputBuffer(10_000)
      while (idx < 0) { drain(0); idx = codec.dequeueInputBuffer(10_000) }
      codec.queueInputBuffer(idx, 0, 0, frames.size * 1_000_000L / fps, MediaCodec.BUFFER_FLAG_END_OF_STREAM)
      var guard = 0
      while (!done && guard++ < 2000) drain(10_000)
    } finally {
      try { codec.stop() } catch (e: Exception) {}
      codec.release()
      try { if (muxing) muxer.stop() } catch (e: Exception) {}
      muxer.release()
    }
    if (!muxing) throw IllegalStateException("Encoder produced no output")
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
