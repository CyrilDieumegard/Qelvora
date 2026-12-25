import XCTest
@testable import Qelvora

final class ModelManagerTests: XCTestCase {
    func testCompactModelShortlistForSmallMemoryMacs() {
        let models = ModelManager.models(for: HardwareProfile(physicalMemoryGB: 8))
            .map(\.name)

        XCTAssertEqual(models, ["qwen2.5:3b", "gemma2:2b"])
    }

    func testStandardModelShortlistForSixteenToThirtyTwoGBMacs() {
        let models = ModelManager.models(for: HardwareProfile(physicalMemoryGB: 16))
            .map(\.name)

        XCTAssertEqual(models, ["qwen2.5:3b", "gemma2:2b", "qwen3:4b-instruct", "gemma4:e4b", "qwen2.5:7b", "mistral:7b"])
    }

    func testPreferredDownloadReflectsMacMemory() {
        XCTAssertEqual(
            ModelManager.preferredModelName(for: HardwareProfile(physicalMemoryGB: 8)),
            "qwen2.5:3b"
        )

        XCTAssertEqual(
            ModelManager.preferredModelName(for: HardwareProfile(physicalMemoryGB: 16)),
            "qwen3:4b-instruct"
        )
    }

    func testLargeModelShortlistForMoreThanThirtyTwoGBMacs() {
        let models = ModelManager.models(for: HardwareProfile(physicalMemoryGB: 64))
            .map(\.name)

        XCTAssertTrue(models.contains("qwen2.5:14b"))
        XCTAssertTrue(models.contains("mistral-nemo:12b"))
    }

    func testEverySuggestedDownloadShowsItsApproximateSize() {
        for memory in [8, 16, 32, 64] {
            let profile = HardwareProfile(physicalMemoryGB: memory)
            let models = ModelManager.models(for: profile)
            XCTAssertTrue(models.allSatisfy { $0.downloadSize != nil })
            XCTAssertTrue(models.contains { $0.name == ModelManager.preferredModelName(for: profile) })
        }
    }

    func testInstalledOllamaModelsAreMergedWithRecommendations() {
        let models = ModelManager.mergedModels(
            recommendedModels: ModelManager.models(for: HardwareProfile(physicalMemoryGB: 16)),
            installedModelNames: ["deepseek-r1:8b", "qwen2.5:7b"],
            selectedModelName: nil
        )

        XCTAssertTrue(models.contains { $0.name == "deepseek-r1:8b" && $0.source == .installed })
        XCTAssertEqual(models.filter { $0.name == "qwen2.5:7b" }.count, 1)
    }

    func testStoredCustomModelIsPreservedWhenNotInstalledYet() {
        let models = ModelManager.mergedModels(
            recommendedModels: ModelManager.models(for: HardwareProfile(physicalMemoryGB: 16)),
            installedModelNames: [],
            selectedModelName: "custom-model:latest"
        )

        XCTAssertTrue(models.contains { $0.name == "custom-model:latest" && $0.source == .custom })
    }

    func testRejectsInvalidCustomModelNames() {
        XCTAssertFalse(ModelManager.isValidOllamaModelName(""))
        XCTAssertFalse(ModelManager.isValidOllamaModelName("model name with spaces"))
        XCTAssertTrue(ModelManager.isValidOllamaModelName("gemma4:e4b"))
        XCTAssertTrue(ModelManager.isValidOllamaModelName("registry.example/team/model:latest"))
    }
}
