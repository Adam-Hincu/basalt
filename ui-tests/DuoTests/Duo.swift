import XCTest

/// How the iPhone Duo is held.
enum Pose: String, CaseIterable {
  case closed
  case openPortrait = "open-portrait"
  case openLandscape = "open-landscape"
  /// Partly open with the fold upright, like a book.
  case book
  /// Partly open with the fold level, like a laptop.
  case laptop
}

/// The app on an iPhone Duo: folds it, taps, and takes screenshots.
@MainActor
final class Duo {
  let app = XCUIApplication(bundleIdentifier: "com.adamhincu.basalt")
  private let test: XCTestCase
  private let name: String
  private var step = 0

  init(_ test: XCTestCase, _ name: String) {
    self.test = test
    self.name = name
  }

  func start(_ pose: Pose) {
    hold(pose)
    // Chatting and generating notes ask for an account otherwise.
    app.launchArguments = ["-previewSignedIn", "yes"]
    app.launch()
    XCTAssertTrue(app.wait(for: .runningForeground, timeout: 60))
    see(app.staticTexts["What did we decide about the prototype?"], timeout: 60)
  }

  func hold(_ pose: Pose) {
    let device = XCUIDevice.shared
    guard let hinge = device.hinge else { return XCTFail("This device has no hinge") }
    let degrees: CGFloat
    switch pose {
    case .closed: degrees = 0
    case .openPortrait, .openLandscape: degrees = 180
    case .book, .laptop: degrees = 110
    }
    hinge.angle = degrees * .pi / 180
    rest(1.5)
    // Upright, it opens to the side: the inner display is landscape then.
    let turned = pose == .openPortrait || pose == .laptop
    device.orientation = turned ? .landscapeLeft : .portrait
    rest(1.5)
  }

  func rest(_ seconds: TimeInterval = 0.8) {
    RunLoop.current.run(until: Date(timeIntervalSinceNow: seconds))
  }

  func see(_ element: XCUIElement, timeout: TimeInterval = 10, line: UInt = #line) {
    XCTAssertTrue(
      element.waitForExistence(timeout: timeout), "\(element) is missing in \(name)", line: line)
  }

  func tap(_ label: String, line: UInt = #line) {
    let found = app.descendants(matching: .any).matching(
      NSPredicate(format: "label == %@", label))
    guard found.firstMatch.waitForExistence(timeout: 10) else {
      return XCTFail("\(label) is missing in \(name)", line: line)
    }
    let element = found.allElementsBoundByIndex.first(where: \.isHittable) ?? found.firstMatch
    element.tap()
    rest(1)
  }

  func hold(row label: String) {
    let row = app.descendants(matching: .any).matching(
      NSPredicate(format: "label BEGINSWITH %@", label)
    ).allElementsBoundByIndex.first(where: \.isHittable)
    guard let row else { return XCTFail("\(label) is missing in \(name)") }
    row.press(forDuration: 1.2)
    rest(1)
  }

  func write(_ text: String) {
    let field = app.descendants(matching: .any).matching(
      NSPredicate(format: "elementType IN %@", [
        XCUIElement.ElementType.textField.rawValue, XCUIElement.ElementType.textView.rawValue,
      ])
    ).firstMatch
    guard field.waitForExistence(timeout: 10) else {
      return XCTFail("The prompt input is missing in \(name)")
    }
    field.tap()
    rest(1)
    field.typeText(text)
    rest(1)
  }

  /// Opens the sidebar, unless it is always there.
  func openSidebar() {
    let button = app.buttons["Open Sidebar"].firstMatch
    if button.exists, button.isHittable { button.tap() }
    rest(1.2)
    see(app.buttons["Trash"].firstMatch)
  }

  /// A screenshot, and where everything in it is.
  func shoot(_ what: String) {
    step += 1
    let title = "\(name)-\(String(format: "%02d", step))-\(what)"
    var screenshot = XCUIScreen.main.screenshot()
    // The simulator hands out a black one now and then, right after a fold.
    for _ in 0..<5 where screenshot.pngRepresentation.count < 60_000 {
      rest(1)
      screenshot = XCUIScreen.main.screenshot()
    }
    let picture = XCTAttachment(screenshot: screenshot)
    picture.name = title
    picture.lifetime = .keepAlways
    test.add(picture)
    let layout = XCTAttachment(string: app.debugDescription)
    layout.name = "\(title)-layout"
    layout.lifetime = .keepAlways
    test.add(layout)
  }
}
