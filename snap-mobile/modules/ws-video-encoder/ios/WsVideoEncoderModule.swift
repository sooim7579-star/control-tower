import AVFoundation
import CoreImage
import ImageIO
import AudioToolbox
import ExpoModulesCore
import UIKit

/* 장면 그림들 → MP4(원본 소리 붙이기 가능), 영상 소리 → 작은 AAC(ADTS) */
/* 한 편 인코딩 세션: 장면을 한 장씩 넣고 끝에 원본 소리를 붙임 */
final class WsSess {
  let writer: AVAssetWriter
  let input: AVAssetWriterInput
  let adaptor: AVAssetWriterInputPixelBufferAdaptor
  let w: Int, h: Int, fps: Int32
  let output: String, vpath: String
  let audio: (String, Double)?
  var idx: Int64 = 0
  init(output: String, fps: Int32, w: Int, h: Int, bitrate: Int, audio: (String, Double)?) throws {
    self.output = output; self.fps = fps; self.w = w; self.h = h; self.audio = audio
    vpath = audio != nil ? output + ".v.mp4" : output
    try? FileManager.default.removeItem(atPath: vpath)
    writer = try AVAssetWriter(outputURL: URL(fileURLWithPath: vpath), fileType: .mp4)
    let settings: [String: Any] = [
      AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: w, AVVideoHeightKey: h,
      AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: bitrate, AVVideoMaxKeyFrameIntervalKey: Int(fps)],
    ]
    input = AVAssetWriterInput(mediaType: .video, outputSettings: settings)
    input.expectsMediaDataInRealTime = false
    guard writer.canAdd(input) else { throw WsVideoEncoderModule.err("Cannot add input") }
    writer.add(input)
    adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: input, sourcePixelBufferAttributes: [
      kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA,
      kCVPixelBufferWidthKey as String: w, kCVPixelBufferHeightKey as String: h,
      kCVPixelBufferIOSurfacePropertiesKey as String: [:],
    ])
    guard writer.startWriting() else { throw writer.error ?? WsVideoEncoderModule.err("startWriting") }
    writer.startSession(atSourceTime: .zero)
  }
  func add(_ path: String, del: Bool) throws {
    try autoreleasepool {
      guard let img = UIImage(contentsOfFile: path)?.cgImage else { throw WsVideoEncoderModule.err("Bad frame \(path)") }
      if del { try? FileManager.default.removeItem(atPath: path) }
      guard let pool = adaptor.pixelBufferPool else { throw WsVideoEncoderModule.err("No pool") }
      var pbo: CVPixelBuffer?
      CVPixelBufferPoolCreatePixelBuffer(nil, pool, &pbo)
      guard let pb = pbo else { throw WsVideoEncoderModule.err("No pixel buffer") }
      CVPixelBufferLockBaseAddress(pb, [])
      let ctx = CGContext(data: CVPixelBufferGetBaseAddress(pb), width: w, height: h, bitsPerComponent: 8,
                          bytesPerRow: CVPixelBufferGetBytesPerRow(pb), space: CGColorSpaceCreateDeviceRGB(),
                          bitmapInfo: CGImageAlphaInfo.noneSkipFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue)
      ctx?.draw(img, in: CGRect(x: 0, y: 0, width: w, height: h))
      CVPixelBufferUnlockBaseAddress(pb, [])
      while !input.isReadyForMoreMediaData { usleep(2000) }
      if !adaptor.append(pb, withPresentationTime: CMTime(value: idx, timescale: fps)) { throw writer.error ?? WsVideoEncoderModule.err("append") }
      idx += 1
    }
  }
  func finish() throws -> String {
    if idx == 0 { throw WsVideoEncoderModule.err("No frames") }
    input.markAsFinished()
    let g = DispatchGroup(); g.enter(); writer.finishWriting { g.leave() }; g.wait()
    if writer.status != .completed { throw writer.error ?? WsVideoEncoderModule.err("writer") }
    if let a = audio {
      do { try WsVideoEncoderModule.addAudio(video: vpath, src: a.0, start: a.1, output: output) }
      catch { try? FileManager.default.removeItem(atPath: output); try FileManager.default.moveItem(atPath: vpath, toPath: output) }
      try? FileManager.default.removeItem(atPath: vpath)
    }
    return output
  }
  func cancel() { if writer.status == .writing { writer.cancelWriting() } }
}

/* 영상 장면을 시간 순서대로 꺼내 JPEG로(회전 반영, 긴 변 maxSide 이하) */
final class WsReader {
  let asset: AVURLAsset
  let track: AVAssetTrack
  let maxSide: Int
  var reader: AVAssetReader?
  var out: AVAssetReaderTrackOutput?
  var curPts: Double = -1
  var lastPath: String? = nil
  var pending: CMSampleBuffer? = nil
  var seq = 0
  let ctx = CIContext(options: [.useSoftwareRenderer: false])
  init(src: String, maxSide: Int) throws {
    asset = AVURLAsset(url: URL(fileURLWithPath: src))
    guard let t = asset.tracks(withMediaType: .video).first else { throw WsVideoEncoderModule.err("novideo") }
    track = t; self.maxSide = maxSide
  }
  func start(_ t: Double) throws {
    reader?.cancelReading()
    let r = try AVAssetReader(asset: asset)
    r.timeRange = CMTimeRange(start: CMTime(seconds: max(0, t - 0.05), preferredTimescale: 600), duration: .positiveInfinity)
    let o = AVAssetReaderTrackOutput(track: track, outputSettings: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA])
    o.alwaysCopiesSampleData = false
    r.add(o)
    guard r.startReading() else { throw r.error ?? WsVideoEncoderModule.err("reader") }
    reader = r; out = o; curPts = -1; lastPath = nil; pending = nil
  }
  func write(_ sb: CMSampleBuffer, dir: String) -> String? {
    guard let pb = CMSampleBufferGetImageBuffer(sb) else { return nil }
    var im = CIImage(cvPixelBuffer: pb)
    let t = track.preferredTransform
    var ori: CGImagePropertyOrientation = .up
    if t.a == 0 && t.b == 1 && t.c == -1 && t.d == 0 { ori = .right }
    else if t.a == 0 && t.b == -1 && t.c == 1 && t.d == 0 { ori = .left }
    else if t.a == -1 && t.b == 0 && t.c == 0 && t.d == -1 { ori = .down }
    im = im.oriented(ori)
    im = im.transformed(by: CGAffineTransform(translationX: -im.extent.origin.x, y: -im.extent.origin.y))
    let big = max(im.extent.width, im.extent.height)
    let sc = min(1.0, CGFloat(maxSide) / big)
    if sc < 1 { im = im.transformed(by: CGAffineTransform(scaleX: sc, y: sc)) }
    seq += 1
    let path = dir + "/v\(seq).jpg"
    guard let cs = CGColorSpace(name: CGColorSpace.sRGB),
          let data = ctx.jpegRepresentation(of: im, colorSpace: cs, options: [CIImageRepresentationOption(rawValue: kCGImageDestinationLossyCompressionQuality as String): 0.88]) else { return nil }
    do { try data.write(to: URL(fileURLWithPath: path)) } catch { return nil }
    return path
  }
  func frames(_ times: [Double], dir: String) throws -> [String] {
    try? FileManager.default.createDirectory(atPath: dir, withIntermediateDirectories: true)
    var res: [String] = []
    if times.isEmpty { return res }
    let tol = 0.017
    if reader == nil || times[0] < curPts - 0.02 || times[0] > curPts + 3 { try start(times[0]) }
    var k = 0
    while k < times.count, let lp = lastPath, times[k] <= curPts + tol { res.append(lp); k += 1 }
    while k < times.count {
      let sbo: CMSampleBuffer? = pending ?? out?.copyNextSampleBuffer()
      pending = nil
      guard let sb = sbo else { while k < times.count { res.append(lastPath ?? ""); k += 1 }; break }
      if CMSampleBufferGetNumSamples(sb) == 0 || CMSampleBufferGetImageBuffer(sb) == nil { continue }
      let pts = CMTimeGetSeconds(CMSampleBufferGetPresentationTimeStamp(sb))
      if pts + tol >= times[k] {
        autoreleasepool { if let p = write(sb, dir: dir) { lastPath = p } }
        curPts = pts
        while k < times.count, times[k] <= pts + tol { res.append(lastPath ?? ""); k += 1 }
      } else { curPts = pts }
    }
    return res
  }
  func close() { reader?.cancelReading(); reader = nil }
}

public class WsVideoEncoderModule: Module {
  static var readers: [Int: WsReader] = [:]
  static var sessions: [Int: WsSess] = [:]
  static var lastId = 0
  static let q = DispatchQueue(label: "ws.video.encoder")

  public func definition() -> ModuleDefinition {
    Name("WsVideoEncoder")

    AsyncFunction("begin") { (o: [String: Any]) -> Int in
      let output = Self.clean(o["output"] as? String ?? "")
      let fps = Int32((o["fps"] as? NSNumber)?.intValue ?? 30)
      let w = (o["width"] as? NSNumber)?.intValue ?? 720
      let h = (o["height"] as? NSNumber)?.intValue ?? 1280
      let br = (o["bitrate"] as? NSNumber)?.intValue ?? 6_000_000
      var au: (String, Double)? = nil
      if let a = o["audio"] as? [String: Any], let src = a["src"] as? String { au = (Self.clean(src), (a["start"] as? NSNumber)?.doubleValue ?? 0) }
      return try await withCheckedThrowingContinuation { cont in
        Self.q.async {
          do { let s = try WsSess(output: output, fps: fps, w: w, h: h, bitrate: br, audio: au); Self.lastId += 1; Self.sessions[Self.lastId] = s; cont.resume(returning: Self.lastId) }
          catch { cont.resume(throwing: error) }
        }
      }
    }
    AsyncFunction("add") { (id: Int, paths: [String]) -> Int in
      return try await withCheckedThrowingContinuation { cont in
        Self.q.async {
          guard let s = Self.sessions[id] else { cont.resume(throwing: Self.err("no session")); return }
          do { for p in paths { try s.add(Self.clean(p), del: true) }; cont.resume(returning: Int(s.idx)) }
          catch { s.cancel(); Self.sessions[id] = nil; cont.resume(throwing: error) }
        }
      }
    }
    AsyncFunction("finish") { (id: Int) -> String in
      return try await withCheckedThrowingContinuation { cont in
        Self.q.async {
          guard let s = Self.sessions.removeValue(forKey: id) else { cont.resume(throwing: Self.err("no session")); return }
          do { cont.resume(returning: try s.finish()) } catch { cont.resume(throwing: error) }
        }
      }
    }
    AsyncFunction("vinfo") { (src: String) -> [String: Any] in
      let a = AVURLAsset(url: URL(fileURLWithPath: Self.clean(src)))
      guard let t = a.tracks(withMediaType: .video).first else { throw Self.err("novideo") }
      let r = t.naturalSize.applying(t.preferredTransform)
      return ["dur": CMTimeGetSeconds(a.duration), "w": Int(abs(r.width).rounded()), "h": Int(abs(r.height).rounded()), "rot": 0, "audio": !a.tracks(withMediaType: .audio).isEmpty]
    }
    AsyncFunction("vopen") { (src: String, maxSide: Int) -> Int in
      let r = try WsReader(src: Self.clean(src), maxSide: maxSide)
      return Self.q.sync { Self.lastId += 1; Self.readers[Self.lastId] = r; return Self.lastId }
    }
    AsyncFunction("vframes") { (id: Int, times: [Double], dir: String) -> [String] in
      return try await withCheckedThrowingContinuation { cont in
        Self.q.async {
          guard let r = Self.readers[id] else { cont.resume(throwing: Self.err("no reader")); return }
          do { cont.resume(returning: try r.frames(times, dir: Self.clean(dir))) } catch { cont.resume(throwing: error) }
        }
      }
    }
    AsyncFunction("vclose") { (id: Int) -> Bool in
      Self.q.sync { Self.readers.removeValue(forKey: id)?.close() }
      return true
    }
    AsyncFunction("cancel") { (id: Int) -> Bool in
      Self.q.sync { Self.sessions.removeValue(forKey: id)?.cancel() }
      return true
    }

    AsyncFunction("encode") { (o: [String: Any]) -> String in
      let folder = Self.clean(o["folder"] as? String ?? "")
      let output = Self.clean(o["output"] as? String ?? "")
      let fps = Int32((o["fps"] as? NSNumber)?.intValue ?? 30)
      let w = (o["width"] as? NSNumber)?.intValue ?? 720
      let h = (o["height"] as? NSNumber)?.intValue ?? 1280
      let br = (o["bitrate"] as? NSNumber)?.intValue ?? 6_000_000
      let audio = o["audio"] as? [String: Any]
      return try await withCheckedThrowingContinuation { cont in
        DispatchQueue.global(qos: .userInitiated).async {
          do {
            if let a = audio, let src = a["src"] as? String {
              let tmp = output + ".v.mp4"
              try Self.encodeVideo(folder: folder, output: tmp, fps: fps, w: w, h: h, bitrate: br)
              try Self.addAudio(video: tmp, src: Self.clean(src), start: (a["start"] as? NSNumber)?.doubleValue ?? 0, output: output)
              try? FileManager.default.removeItem(atPath: tmp)
            } else {
              try Self.encodeVideo(folder: folder, output: output, fps: fps, w: w, h: h, bitrate: br)
            }
            cont.resume(returning: output)
          } catch { cont.resume(throwing: error) }
        }
      }
    }

    AsyncFunction("audioAac") { (o: [String: Any]) -> String in
      let src = Self.clean(o["src"] as? String ?? "")
      let output = Self.clean(o["output"] as? String ?? "")
      let maxSec = (o["maxSec"] as? NSNumber)?.doubleValue ?? 0
      return try await withCheckedThrowingContinuation { cont in
        DispatchQueue.global(qos: .userInitiated).async {
          do { try Self.audioAac(src: src, output: output, maxSec: maxSec); cont.resume(returning: output) }
          catch { cont.resume(throwing: error) }
        }
      }
    }
  }

  static func clean(_ s: String) -> String {
    if let u = URL(string: s), u.scheme == "file" { return u.path }
    return s
  }
  static func err(_ m: String) -> NSError { NSError(domain: "WsVideoEncoder", code: 1, userInfo: [NSLocalizedDescriptionKey: m]) }

  static func encodeVideo(folder: String, output: String, fps: Int32, w: Int, h: Int, bitrate: Int) throws {
    try? FileManager.default.removeItem(atPath: output)
    let dir = folder.hasSuffix("/") ? folder : folder + "/"
    let names = try FileManager.default.contentsOfDirectory(atPath: dir)
      .filter { $0.hasSuffix(".png") || $0.hasSuffix(".jpg") }
      .sorted { $0.localizedStandardCompare($1) == .orderedAscending }
    if names.isEmpty { throw err("No frames") }
    let writer = try AVAssetWriter(outputURL: URL(fileURLWithPath: output), fileType: .mp4)
    let settings: [String: Any] = [
      AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: w, AVVideoHeightKey: h,
      AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: bitrate, AVVideoMaxKeyFrameIntervalKey: Int(fps)],
    ]
    let input = AVAssetWriterInput(mediaType: .video, outputSettings: settings)
    input.expectsMediaDataInRealTime = false
    guard writer.canAdd(input) else { throw err("Cannot add input") }
    writer.add(input)
    let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: input, sourcePixelBufferAttributes: [
      kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA,
      kCVPixelBufferWidthKey as String: w, kCVPixelBufferHeightKey as String: h,
      kCVPixelBufferIOSurfacePropertiesKey as String: [:],
    ])
    guard writer.startWriting() else { throw writer.error ?? err("startWriting") }
    writer.startSession(atSourceTime: .zero)
    var idx: Int64 = 0
    for name in names {
      try autoreleasepool {
        guard let img = UIImage(contentsOfFile: dir + name)?.cgImage else { throw err("Bad frame \(name)") }
        guard let pool = adaptor.pixelBufferPool else { throw err("No pool") }
        var pbo: CVPixelBuffer?
        CVPixelBufferPoolCreatePixelBuffer(nil, pool, &pbo)
        guard let pb = pbo else { throw err("No pixel buffer") }
        CVPixelBufferLockBaseAddress(pb, [])
        let ctx = CGContext(data: CVPixelBufferGetBaseAddress(pb), width: w, height: h, bitsPerComponent: 8,
                            bytesPerRow: CVPixelBufferGetBytesPerRow(pb), space: CGColorSpaceCreateDeviceRGB(),
                            bitmapInfo: CGImageAlphaInfo.noneSkipFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue)
        ctx?.draw(img, in: CGRect(x: 0, y: 0, width: w, height: h))
        CVPixelBufferUnlockBaseAddress(pb, [])
        while !input.isReadyForMoreMediaData { usleep(2000) }
        if !adaptor.append(pb, withPresentationTime: CMTime(value: idx, timescale: fps)) { throw writer.error ?? err("append") }
        idx += 1
      }
    }
    input.markAsFinished()
    let g = DispatchGroup(); g.enter(); writer.finishWriting { g.leave() }; g.wait()
    if writer.status != .completed { throw writer.error ?? err("writer") }
  }

  /* 만든 영상 + 원본 영상의 소리(start초부터 영상 길이만큼) → 한 파일 (다시 압축하지 않음) */
  static func addAudio(video: String, src: String, start: Double, output: String) throws {
    try? FileManager.default.removeItem(atPath: output)
    let v = AVURLAsset(url: URL(fileURLWithPath: video)), a = AVURLAsset(url: URL(fileURLWithPath: src))
    let comp = AVMutableComposition()
    guard let vt = v.tracks(withMediaType: .video).first,
          let cv = comp.addMutableTrack(withMediaType: .video, preferredTrackID: kCMPersistentTrackID_Invalid) else { throw err("video track") }
    let dur = v.duration
    try cv.insertTimeRange(CMTimeRange(start: .zero, duration: dur), of: vt, at: .zero)
    if let at = a.tracks(withMediaType: .audio).first, let ca = comp.addMutableTrack(withMediaType: .audio, preferredTrackID: kCMPersistentTrackID_Invalid) {
      let s = CMTime(seconds: start, preferredTimescale: 600)
      let avail = CMTimeSubtract(a.duration, s)
      let d = CMTimeMinimum(dur, avail)
      if CMTimeGetSeconds(d) > 0.05 { try ca.insertTimeRange(CMTimeRange(start: s, duration: d), of: at, at: .zero) }
    }
    guard let ex = AVAssetExportSession(asset: comp, presetName: AVAssetExportPresetPassthrough) else { throw err("export") }
    ex.outputURL = URL(fileURLWithPath: output); ex.outputFileType = .mp4; ex.shouldOptimizeForNetworkUse = true
    let g = DispatchGroup(); g.enter(); ex.exportAsynchronously { g.leave() }; g.wait()
    if ex.status != .completed { throw ex.error ?? err("export failed") }
  }

  /* 영상 소리 → 16kHz 한 채널 AAC(ADTS) — AI가 들을 작은 소리 파일 */
  static func audioAac(src: String, output: String, maxSec: Double) throws {
    try? FileManager.default.removeItem(atPath: output)
    let asset = AVURLAsset(url: URL(fileURLWithPath: src))
    guard let track = asset.tracks(withMediaType: .audio).first else { throw err("noaudio") }
    let reader = try AVAssetReader(asset: asset)
    if maxSec > 0 { reader.timeRange = CMTimeRange(start: .zero, duration: CMTime(seconds: maxSec, preferredTimescale: 600)) }
    let out = AVAssetReaderTrackOutput(track: track, outputSettings: [
      AVFormatIDKey: kAudioFormatLinearPCM, AVSampleRateKey: 16000, AVNumberOfChannelsKey: 1,
      AVLinearPCMBitDepthKey: 16, AVLinearPCMIsFloatKey: false, AVLinearPCMIsBigEndianKey: false, AVLinearPCMIsNonInterleaved: false,
    ])
    reader.add(out)
    var dst = AudioStreamBasicDescription(mSampleRate: 16000, mFormatID: kAudioFormatMPEG4AAC, mFormatFlags: 0, mBytesPerPacket: 0,
                                          mFramesPerPacket: 1024, mBytesPerFrame: 0, mChannelsPerFrame: 1, mBitsPerChannel: 0, mReserved: 0)
    var cli = AudioStreamBasicDescription(mSampleRate: 16000, mFormatID: kAudioFormatLinearPCM,
                                          mFormatFlags: kLinearPCMFormatFlagIsSignedInteger | kLinearPCMFormatFlagIsPacked,
                                          mBytesPerPacket: 2, mFramesPerPacket: 1, mBytesPerFrame: 2, mChannelsPerFrame: 1, mBitsPerChannel: 16, mReserved: 0)
    var ref: ExtAudioFileRef?
    var st = ExtAudioFileCreateWithURL(URL(fileURLWithPath: output) as CFURL, kAudioFileAAC_ADTSType, &dst, nil, AudioFileFlags.eraseFile.rawValue, &ref)
    guard st == noErr, let f = ref else { throw err("aac create \(st)") }
    defer { ExtAudioFileDispose(f) }
    st = ExtAudioFileSetProperty(f, kExtAudioFilePropertyID_ClientDataFormat, UInt32(MemoryLayout<AudioStreamBasicDescription>.size), &cli)
    if st != noErr { throw err("aac client \(st)") }
    var conv: AudioConverterRef?
    var csz = UInt32(MemoryLayout<AudioConverterRef?>.size)
    if ExtAudioFileGetProperty(f, kExtAudioFileProperty_AudioConverter, &csz, &conv) == noErr, let c = conv {
      var bitrate: UInt32 = 32000
      AudioConverterSetProperty(c, kAudioConverterEncodeBitRate, UInt32(MemoryLayout<UInt32>.size), &bitrate)
      var nilCfg: CFArray? = nil
      ExtAudioFileSetProperty(f, kExtAudioFileProperty_ConverterConfig, UInt32(MemoryLayout<CFArray?>.size), &nilCfg)
    }
    guard reader.startReading() else { throw reader.error ?? err("reader") }
    while let sb = out.copyNextSampleBuffer() {
      var abl = AudioBufferList()
      var bb: CMBlockBuffer?
      let r = CMSampleBufferGetAudioBufferListWithRetainedBlockBuffer(sb, bufferListSizeNeededOut: nil, bufferListOut: &abl,
        bufferListSize: MemoryLayout<AudioBufferList>.size, blockBufferAllocator: nil, blockBufferMemoryAllocator: nil,
        flags: kCMSampleBufferFlag_AudioBufferList_Assure16ByteAlignment, blockBufferOut: &bb)
      if r != noErr { continue }
      let frames = UInt32(CMSampleBufferGetNumSamples(sb))
      if frames > 0 { st = ExtAudioFileWrite(f, frames, &abl); if st != noErr { throw err("aac write \(st)") } }
    }
    if reader.status == .failed { throw reader.error ?? err("read") }
  }
}
