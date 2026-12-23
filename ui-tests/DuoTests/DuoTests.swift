import XCTest

/// Every screen in every pose, and what has to survive a fold. The screenshots
/// are for a person to look at; the checks are for what one could miss there.
@MainActor
final class DuoTests: XCTestCase {
  override func setUp() async throws {
    continueAfterFailure = true
  }

  func testChatInEveryPose() {
    let duo = Duo(self, "chat")
    duo.start(.closed)
    duo.shoot("closed")
    for pose in [Pose.openPortrait, .openLandscape, .book, .laptop, .closed] {
      duo.hold(pose)
      duo.shoot(pose.rawValue)
      duo.see(duo.app.staticTexts["What did we decide about the prototype?"])
    }
  }

  func testNoteInEveryPose() {
    let duo = Duo(self, "note")
    duo.start(.closed)
    duo.tap("Note")
    duo.see(duo.app.buttons["Play"].firstMatch)
    duo.shoot("closed")
    duo.app.swipeUp()
    duo.app.swipeUp()
    duo.rest()
    duo.shoot("closed-scrolled")
    for pose in [Pose.openPortrait, .openLandscape, .book, .laptop, .closed] {
      duo.hold(pose)
      duo.shoot(pose.rawValue)
    }
    duo.app.swipeDown(velocity: .fast)
    duo.app.swipeDown(velocity: .fast)
    duo.see(duo.app.buttons["Play"].firstMatch)
    duo.tap("Chat")
    duo.shoot("back-on-chat")
    // Folded while it was out of sight, and still in the bar at the side.
    let record = duo.app.buttons["Record"].firstMatch.frame
    XCTAssertGreaterThan(record.minX, duo.app.frame.width * 0.8)
  }

  func testSidebarClosed() {
    let duo = Duo(self, "sidebar")
    duo.start(.closed)
    duo.openSidebar()
    duo.shoot("open")
    duo.hold(row: "Interview with Maya")
    duo.shoot("menu")
    duo.tap("Pin")
    duo.shoot("pinned")
    duo.app.swipeUp()
    duo.rest()
    duo.shoot("scrolled")
    // Opened up with the sidebar out: it stays, now beside the note.
    duo.hold(.openLandscape)
    duo.shoot("unfolded")
    XCTAssertFalse(duo.app.buttons["Open Sidebar"].exists)
    duo.hold(.closed)
    duo.shoot("folded-again")
    duo.see(duo.app.buttons["Open Sidebar"].firstMatch)
  }

  func testSidebarOpen() {
    let duo = Duo(self, "beside")
    duo.start(.openLandscape)
    duo.hold(row: "Interview with Maya")
    duo.shoot("menu")
    duo.tap("Rename")
    duo.shoot("rename")
    duo.tap("Cancel")
    duo.tap("Biology lecture 12")
    duo.shoot("picked")
    duo.hold(.openPortrait)
    duo.shoot("picked-portrait")
    duo.hold(.closed)
    duo.shoot("picked-closed")
    duo.see(duo.app.staticTexts["Biology lecture 12"].firstMatch)
  }

  func testRecordingInEveryPose() {
    let duo = Duo(self, "recording")
    duo.start(.openPortrait)
    let row = duo.app.descendants(matching: .any).matching(
      NSPredicate(format: "label BEGINSWITH %@", "Walk to the office")
    ).firstMatch
    for _ in 0..<4 where !row.isHittable {
      duo.app.windows.firstMatch.coordinate(withNormalizedOffset: CGVector(dx: 0.2, dy: 0.7))
        .press(
          forDuration: 0.05,
          thenDragTo: duo.app.windows.firstMatch.coordinate(
            withNormalizedOffset: CGVector(dx: 0.2, dy: 0.3)))
      duo.rest()
    }
    row.tap()
    duo.rest(1.5)
    for pose in [Pose.openPortrait, .openLandscape, .book, .laptop, .closed] {
      duo.hold(pose)
      duo.shoot(pose.rawValue)
      duo.see(duo.app.buttons["Generate Notes"].firstMatch)
    }
  }

  func testTypingThroughAFold() {
    let duo = Duo(self, "typing")
    duo.start(.closed)
    duo.write("Still here after")
    duo.shoot("closed")
    for pose in [Pose.openPortrait, .openLandscape, .book, .laptop, .closed] {
      duo.hold(pose)
      duo.shoot(pose.rawValue)
      let field = duo.app.descendants(matching: .any).matching(
        NSPredicate(format: "value CONTAINS %@", "Still here after")
      ).firstMatch
      XCTAssertTrue(field.exists, "The draft is lost in \(pose)")
    }
    duo.tap("Send")
    duo.shoot("sent")
    duo.hold(.openLandscape)
    duo.write("One more")
    duo.tap("Send")
    duo.shoot("sent-open")
  }

  func testRecordSheet() {
    let duo = Duo(self, "record")
    duo.start(.closed)
    duo.tap("Record")
    duo.see(duo.app.buttons["Stop"].firstMatch, timeout: 20)
    for pose in [Pose.closed, .openPortrait, .openLandscape, .book, .laptop] {
      duo.hold(pose)
      duo.shoot(pose.rawValue)
      duo.see(duo.app.buttons["Stop"].firstMatch)
    }
    duo.tap("Stop")
    duo.shoot("stopped")
    duo.hold(.closed)
    duo.openSidebar()
    duo.tap("Record")
    duo.see(duo.app.buttons["Stop"].firstMatch, timeout: 20)
    duo.shoot("from-sidebar")
    duo.hold(.openLandscape)
    duo.shoot("from-sidebar-unfolded")
    duo.tap("Stop")
    duo.shoot("from-sidebar-stopped")
  }

  func testSettings() {
    let duo = Duo(self, "settings")
    duo.start(.closed)
    duo.openSidebar()
    duo.tap("Settings")
    duo.see(duo.app.staticTexts["Custom Rules"].firstMatch)
    duo.shoot("closed")
    duo.tap("Theme")
    duo.shoot("theme-closed")
    for pose in [Pose.openPortrait, .openLandscape, .book, .laptop] {
      duo.hold(pose)
      duo.shoot("theme-\(pose.rawValue)")
    }
    duo.tap("Settings")
    duo.shoot("back")
    duo.tap("Close")
    duo.shoot("dismissed")
  }

  func testTrashAndDevTools() {
    let duo = Duo(self, "sheets")
    duo.start(.closed)
    duo.openSidebar()
    duo.tap("Trash")
    duo.see(duo.app.staticTexts["Old grocery list"].firstMatch)
    for pose in [Pose.closed, .openPortrait, .openLandscape, .book, .laptop] {
      duo.hold(pose)
      duo.shoot("trash-\(pose.rawValue)")
    }
    duo.tap("Close")
    duo.tap("Development Tools")
    for pose in [Pose.laptop, .openLandscape, .closed] {
      duo.hold(pose)
      duo.shoot("dev-tools-\(pose.rawValue)")
    }
    duo.tap("Close")
    duo.shoot("dismissed")
  }

  func testMenuThroughAFold() {
    let duo = Duo(self, "menu")
    duo.start(.openLandscape)
    duo.hold(row: "Interview with Maya")
    duo.hold(.book)
    duo.shoot("book")
    duo.hold(.closed)
    duo.shoot("closed")
  }
}
