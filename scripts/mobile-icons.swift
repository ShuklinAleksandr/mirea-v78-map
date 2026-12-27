// Rebuild native assets from the same geometric cube mark used by src/ui/icons.js.
// Run on macOS: swift scripts/mobile-icons.swift
import AppKit

let root = URL(fileURLWithPath: FileManager.default.currentDirectoryPath)
enum Artwork {
    case launcher, roundLauncher, foreground, splash
}

func render(_ size: Int, artwork: Artwork) -> Data {
    let splash = artwork == .splash
    // AppKit needs a supported drawing context even for opaque artwork.
    // A three-channel bitmap can silently produce a solid black launch screen.
    let bitmap = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: size, pixelsHigh: size,
        bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false,
        colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
    guard let context = NSGraphicsContext(bitmapImageRep: bitmap) else {
        fatalError("Cannot create a drawing context for \(artwork) at \(size) px")
    }
    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current = context
    NSGraphicsContext.current?.imageInterpolation = .high
    let rect = NSRect(x: 0, y: 0, width: size, height: size)
    let blue = NSColor(red: 0.15, green: 0.36, blue: 0.91, alpha: 1)
    switch artwork {
    case .splash:
        NSColor(red: 0.957, green: 0.961, blue: 0.969, alpha: 1).setFill()
        NSBezierPath(rect: rect).fill()
    case .launcher:
        blue.setFill()
        let radius = CGFloat(size) * 0.18
        NSBezierPath(roundedRect: rect, xRadius: radius, yRadius: radius).fill()
    case .roundLauncher:
        blue.setFill()
        NSBezierPath(ovalIn: rect).fill()
    case .foreground:
        break // The adaptive icon supplies its own background and mask.
    }
    let scale = CGFloat(size) * (splash ? 0.075 : 0.52) / 24
    let origin = CGFloat(size) / 2 - 12 * scale
    func point(_ x: CGFloat, _ y: CGFloat) -> NSPoint {
        NSPoint(x: origin + x * scale, y: CGFloat(size) - origin - y * scale)
    }
    let p = NSBezierPath()
    p.move(to: point(12, 2)); p.line(to: point(21, 7)); p.line(to: point(21, 17))
    p.line(to: point(12, 22)); p.line(to: point(3, 17)); p.line(to: point(3, 7)); p.close()
    p.move(to: point(3, 7)); p.line(to: point(12, 12)); p.line(to: point(21, 7))
    p.move(to: point(12, 12)); p.line(to: point(12, 22))
    p.lineWidth = 1.45 * scale
    p.lineJoinStyle = .round
    p.lineCapStyle = .round
    (splash ? blue : .white).setStroke()
    p.stroke()
    NSGraphicsContext.restoreGraphicsState()
    return bitmap.representation(using: .png, properties: [:])!
}
let resources = root.appendingPathComponent("android/app/src/main/res")
func write(_ path: String, _ size: Int, _ artwork: Artwork) throws {
    let target = resources.appendingPathComponent(path)
    let data = render(size, artwork: artwork)
    if (try? Data(contentsOf: target)) == data { return }
    try FileManager.default.createDirectory(at: target.deletingLastPathComponent(), withIntermediateDirectories: true)
    try data.write(to: target, options: .atomic)
}
for (density, size, foregroundSize) in [("mdpi",48,108), ("hdpi",72,162), ("xhdpi",96,216), ("xxhdpi",144,324), ("xxxhdpi",192,432)] {
    let folder = "mipmap-\(density)"
    try write("\(folder)/ic_launcher.png", size, .launcher)
    try write("\(folder)/ic_launcher_round.png", size, .roundLauncher)
    try write("\(folder)/ic_launcher_foreground.png", foregroundSize, .foreground)
}
try write("drawable-nodpi/splash.png", 512, .splash)
print("Native cube icons and launch screen regenerated.")
