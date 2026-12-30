import AVFoundation; import AppKit
let files = try FileManager.default.contentsOfDirectory(atPath: "frames").filter { $0.hasSuffix(".jpg") }.sorted()
let silent = URL(fileURLWithPath: "silent.mp4"), out = URL(fileURLWithPath: "out.mp4")
for u in [silent, out] { try? FileManager.default.removeItem(at: u) }
let writer = try AVAssetWriter(outputURL: silent, fileType: .mp4)
let input = AVAssetWriterInput(mediaType: .video, outputSettings: [AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: 1920, AVVideoHeightKey: 1080, AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: 340_000, AVVideoMaxKeyFrameIntervalKey: 150, AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel]])
input.expectsMediaDataInRealTime = false
let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: input, sourcePixelBufferAttributes: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA, kCVPixelBufferWidthKey as String: 1920, kCVPixelBufferHeightKey as String: 1080])
writer.add(input); writer.startWriting(); writer.startSession(atSourceTime: .zero)
for (i, f) in files.enumerated() { autoreleasepool {
  while !input.isReadyForMoreMediaData { usleep(1000) }
  let src = CGImageSourceCreateWithURL(URL(fileURLWithPath: "frames/" + f) as CFURL, nil)!, image = CGImageSourceCreateImageAtIndex(src, 0, nil)!
  var b: CVPixelBuffer?; CVPixelBufferPoolCreatePixelBuffer(nil, adaptor.pixelBufferPool!, &b); let p = b!
  CVPixelBufferLockBaseAddress(p, [])
  CGContext(data: CVPixelBufferGetBaseAddress(p), width: 1920, height: 1080, bitsPerComponent: 8, bytesPerRow: CVPixelBufferGetBytesPerRow(p), space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue)!.draw(image, in: CGRect(x: 0, y: 0, width: 1920, height: 1080))
  CVPixelBufferUnlockBaseAddress(p, [])
  if !adaptor.append(p, withPresentationTime: CMTime(value: CMTimeValue(i), timescale: 30)) { fatalError("\(writer.error!)") }
} }
input.markAsFinished(); await writer.finishWriting()
let mix = AVMutableComposition()
for (u, kind) in [(silent, AVMediaType.video), (URL(fileURLWithPath: "voice.m4a"), .audio)] {
  let a = AVURLAsset(url: u), t = try await a.loadTracks(withMediaType: kind)[0], d = try await a.load(.duration)
  try mix.addMutableTrack(withMediaType: kind, preferredTrackID: kCMPersistentTrackID_Invalid)!.insertTimeRange(CMTimeRange(start: .zero, duration: d), of: t, at: .zero)
}
let export = AVAssetExportSession(asset: mix, presetName: AVAssetExportPresetPassthrough)!
export.shouldOptimizeForNetworkUse = true
try await export.export(to: out, as: .mp4)
print("frames", files.count, "seconds", try await AVURLAsset(url: out).load(.duration).seconds)
