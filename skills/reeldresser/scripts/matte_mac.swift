// Person + foreground masks with Apple Vision. macOS 14+ (foreground masks; person masks need macOS 12).
// Usage: matte_mac WIDTH HEIGHT < frames.bgra > masks.gray
// Reads raw BGRA frames on stdin. For each one writes two WIDTH*HEIGHT 8-bit planes on stdout:
// person segmentation, then foreground instances (all zero when unavailable), followed by 4 faces as
// Float32 x, y, w, h in pixels from the top left (every 5th frame; unused slots are zero).
import Accelerate
import CoreVideo
import Foundation
import Vision

func fail(_ s: String) -> Never {
  FileHandle.standardError.write((s + "\n").data(using: .utf8)!)
  exit(1)
}
guard CommandLine.arguments.count == 3, let W = Int(CommandLine.arguments[1]), let H = Int(CommandLine.arguments[2]),
  W > 0, H > 0
else { fail("usage: matte_mac WIDTH HEIGHT") }

var made: CVPixelBuffer?
CVPixelBufferCreate(nil, W, H, kCVPixelFormatType_32BGRA, [kCVPixelBufferIOSurfacePropertiesKey: [:]] as CFDictionary, &made)
guard let frame = made else { fail("cannot allocate a frame") }

func readFrame() -> Bool {
  CVPixelBufferLockBaseAddress(frame, [])
  defer { CVPixelBufferUnlockBaseAddress(frame, []) }
  let base = CVPixelBufferGetBaseAddress(frame)!, stride = CVPixelBufferGetBytesPerRow(frame)
  for y in 0..<H where fread(base + y * stride, 1, W * 4, stdin) != W * 4 { return false }
  return true
}

/// Any one-component mask, scaled to WIDTH x HEIGHT, 8 bit.
func plane(_ m: CVPixelBuffer) -> [UInt8] {
  CVPixelBufferLockBaseAddress(m, .readOnly)
  defer { CVPixelBufferUnlockBaseAddress(m, .readOnly) }
  var out = [UInt8](repeating: 0, count: W * H)
  let w = CVPixelBufferGetWidth(m), h = CVPixelBufferGetHeight(m), rb = CVPixelBufferGetBytesPerRow(m)
  var src = vImage_Buffer(data: CVPixelBufferGetBaseAddress(m), height: vImagePixelCount(h), width: vImagePixelCount(w), rowBytes: rb)
  out.withUnsafeMutableBytes { p in
    var dst = vImage_Buffer(data: p.baseAddress, height: vImagePixelCount(H), width: vImagePixelCount(W), rowBytes: W)
    if CVPixelBufferGetPixelFormatType(m) == kCVPixelFormatType_OneComponent32Float {
      var tmp = [UInt8](repeating: 0, count: w * h)
      tmp.withUnsafeMutableBytes { t in
        var mid = vImage_Buffer(data: t.baseAddress, height: vImagePixelCount(h), width: vImagePixelCount(w), rowBytes: w)
        vImageConvert_PlanarFtoPlanar8(&src, &mid, 1, 0, vImage_Flags(kvImageNoFlags))
        vImageScale_Planar8(&mid, &dst, nil, vImage_Flags(kvImageNoFlags))
      }
    } else {
      vImageScale_Planar8(&src, &dst, nil, vImage_Flags(kvImageNoFlags))
    }
  }
  return out
}
func emit(_ a: [UInt8]) { if fwrite(a, 1, a.count, stdout) != a.count { fail("cannot write masks") } }

let person = VNGeneratePersonSegmentationRequest()
person.qualityLevel = .accurate
person.outputPixelFormat = kCVPixelFormatType_OneComponent8
let sequence = VNSequenceRequestHandler()
let empty = [UInt8](repeating: 0, count: W * H)

let faceSlots = 4
var index = 0

while readFrame() {
  autoreleasepool {
    do { try sequence.perform([person], on: frame) } catch { fail("Vision: \(error.localizedDescription)") }
    emit(person.results?.first.map { plane($0.pixelBuffer) } ?? empty)
    var front = empty
    if #available(macOS 14.0, *) {
      let handler = VNImageRequestHandler(cvPixelBuffer: frame), q = VNGenerateForegroundInstanceMaskRequest()
      if (try? handler.perform([q])) != nil, let r = q.results?.first,
        let m = try? r.generateScaledMaskForImage(forInstances: r.allInstances, from: handler)
      { front = plane(m) }
    }
    emit(front)
    var boxes = [Float32](repeating: 0, count: faceSlots * 4)
    if index % 5 == 0 {
      let q = VNDetectFaceRectanglesRequest()
      try? VNImageRequestHandler(cvPixelBuffer: frame).perform([q])
      let found = (q.results ?? []).sorted { $0.boundingBox.width > $1.boundingBox.width }
      for (n, face) in found.prefix(faceSlots).enumerated() {
        let b = face.boundingBox
        boxes[n * 4] = Float32(b.minX) * Float32(W)
        boxes[n * 4 + 1] = Float32(1 - b.maxY) * Float32(H)
        boxes[n * 4 + 2] = Float32(b.width) * Float32(W)
        boxes[n * 4 + 3] = Float32(b.height) * Float32(H)
      }
    }
    boxes.withUnsafeBytes { if fwrite($0.baseAddress, 1, $0.count, stdout) != $0.count { fail("cannot write faces") } }
    index += 1
    fflush(stdout)
  }
}
