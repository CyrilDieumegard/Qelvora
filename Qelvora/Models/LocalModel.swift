import Foundation

struct LocalModel: Identifiable, Hashable, Codable {
    enum Tier: String, Codable {
        case compact
        case standard
        case large
    }

    enum Source: String, Codable {
        case recommended
        case installed
        case custom
    }

    let name: String
    let displayName: String
    let tier: Tier
    let detail: String
    let source: Source

    init(
        name: String,
        displayName: String,
        tier: Tier,
        detail: String,
        source: Source = .recommended
    ) {
        self.name = name
        self.displayName = displayName
        self.tier = tier
        self.detail = detail
        self.source = source
    }

    var id: String {
        name
    }

    var downloadSize: String? {
        switch name {
        case "qwen2.5:3b": "≈ 1.9 GB"
        case "qwen3:4b-instruct": "≈ 2.5 GB"
        case "gemma2:2b": "≈ 1.6 GB"
        case "qwen2.5:7b": "≈ 4.7 GB"
        case "mistral:7b": "≈ 4.4 GB"
        case "llama3.1:8b": "≈ 4.9 GB"
        case "qwen2.5:14b": "≈ 9.0 GB"
        case "mistral-nemo:12b": "≈ 7.1 GB"
        case "gemma4:e4b": "≈ 6.6–9.5 GB"
        default: nil
        }
    }

    var isDownloadable: Bool {
        source == .recommended
    }

    func menuTitle(installedModelNames: Set<String>) -> String {
        installedModelNames.contains(name) ? displayName : "\(displayName) - not installed"
    }
}
