// Append the private text recognizer from Qelvora 0.1.28 to this file
// when compiling. This program uses bitmaps in memory, never the screen.
import AppKit
import CoreText
import Vision

private struct Spec: Decodable {
    struct Row: Decodable { let id: String; let input: String }
    let font: String
    let pixels: [Int]
    let padding: Int
    let cases: [Row]
}
private struct Reading: Encodable {
    let id: String
    let px: Int
    let width: Int
    let height: Int
    let text: String?
}
private enum RenderingError: Error { case font, context, image }

/// One typographic unit is one image pixel. Draw the original text anew at each size.
private func frame(_ value: String, _ spec: Spec, _ px: Int) throws -> CGImage {
    let font = CTFontCreateWithName(spec.font as CFString, CGFloat(px), nil)
    guard CTFontCopyPostScriptName(font) as String == spec.font else { throw RenderingError.font }
    let attributes: [NSAttributedString.Key: Any] = [
        NSAttributedString.Key(kCTFontAttributeName as String): font,
        NSAttributedString.Key(kCTForegroundColorAttributeName as String): CGColor(gray: 0, alpha: 1)
    ]
    let line = CTLineCreateWithAttributedString(NSAttributedString(string: value, attributes: attributes))
    var ascent: CGFloat = 0
    var descent: CGFloat = 0
    let width = Int(ceil(CTLineGetTypographicBounds(line, &ascent, &descent, nil))) + spec.padding * 2
    let height = Int(ceil(ascent) + ceil(descent)) + spec.padding * 2
    guard let ctx = CGContext(data: nil, width: width, height: height, bitsPerComponent: 8,
                              bytesPerRow: 4 * width, space: CGColorSpace(name: CGColorSpace.sRGB)!,
                              bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else {
        throw RenderingError.context
    }
    ctx.setFillColor(CGColor(gray: 1, alpha: 1))
    ctx.fill(CGRect(x: 0, y: 0, width: width, height: height))
    ctx.setShouldAntialias(true)
    ctx.setShouldSmoothFonts(false)
    ctx.textPosition = CGPoint(x: CGFloat(spec.padding), y: CGFloat(spec.padding) + ceil(descent))
    CTLineDraw(line, ctx)
    guard let image = ctx.makeImage() else { throw RenderingError.image }
    return image
}

@main
struct ReadLines {
    static func main() async throws {
        let spec = try JSONDecoder().decode(Spec.self, from: FileHandle.standardInput.readDataToEndOfFile())
        let reader = SelectionTextRecognizer()
        var output = [Reading]()
        for px in spec.pixels {
            for row in spec.cases {
                let image = try frame(row.input, spec, px)
                let words = await reader.recognizeVisibleText(in: image)
                let text = words.map(cleanedSelectionOCRText).flatMap { $0.nilIfEmpty }
                output.append(Reading(id: row.id, px: px, width: image.width, height: image.height, text: text))
            }
        }
        let encoder = JSONEncoder()
        encoder.outputFormatting = [.prettyPrinted, .sortedKeys, .withoutEscapingSlashes]
        FileHandle.standardOutput.write(try encoder.encode(output))
    }
}
