import AVFoundation
import ExpoModulesCore
import ExpoUI
import SwiftUI

final class WaveformViewProps: UIBaseViewProps {
  /// The expo-audio recorder. Any `AudioRecorder` is a `SharedRef<AVAudioRecorder>`.
  @Field var recorder: SharedRef<AVAudioRecorder>?
  @Field var paused: Bool = false
  /// Pill and dot width (also the dot diameter).
  @Field var bar: Double = 4
  /// Gap between two slots.
  @Field var gap: Double = 6
  /// Tallest pill. The view is always exactly this tall.
  @Field var height: Double = 56
  /// Recorded pills.
  @Field var tint: Color = .accentColor
  /// Upcoming dots. Should be opaque so the fade is an exact blend.
  @Field var track: Color = Color(uiColor: .systemGray3)
}

/// Scrolling recording waveform.
///
/// Slots move right to left at a constant speed. Right of the playhead they are
/// gray dots. When a slot crosses the playhead it takes the loudest level heard
/// since the previous slot, then eases once from a gray dot to a tinted pill of
/// that height. Its height never changes after that.
///
/// Everything is laid out from fixed point values, never from the view's
/// height, so the sheet's rubber-band stretch cannot distort the pills.
struct WaveformView: ExpoSwiftUI.View {
  @ObservedObject var props: WaveformViewProps
  @StateObject private var timeline = WaveformTimeline()

  init(props: WaveformViewProps) {
    self.props = props
  }

  var body: some View {
    let style = WaveformStyle(
      bar: CGFloat(props.bar),
      gap: CGFloat(props.gap),
      height: CGFloat(props.height),
      tint: props.tint,
      track: props.track
    )
    let recorder = props.recorder

    TimelineView(.animation(minimumInterval: nil, paused: props.paused || recorder == nil)) { context in
      Canvas { canvas, size in
        timeline.advance(recorder: recorder, at: context.date)
        timeline.draw(in: &canvas, size: size, style: style)
      }
    }
    .frame(maxWidth: .infinity)
    .frame(height: style.height)
    .allowsHitTesting(false)
    .accessibilityHidden(true)
  }
}

struct WaveformStyle {
  let bar: CGFloat
  let gap: CGFloat
  let height: CGFloat
  let tint: Color
  let track: Color
}

/// Clock, level history and drawing. Fixed-size storage: memory stays flat for
/// recordings of any length, and nothing here retains the recorder.
final class WaveformTimeline: ObservableObject {
  /// One new pill every 80 ms: 12.5 pills a second. Short enough that a pill
  /// appears right after the sound, long enough that each one reads clearly.
  static let interval: TimeInterval = 0.08
  /// Dot-to-pill ease. Ease-out, so most of the growth lands in the first slot.
  static let grow: TimeInterval = 0.22
  /// Where pills appear, as a fraction of the width.
  static let playhead: CGFloat = 0.58
  /// Quietest pill, in bar widths. Silence still reads as a short pill.
  static let minimum: CGFloat = 2.5
  /// Meter range mapped onto the pill heights, in dBFS.
  static let quietest: Float = -50
  static let loudest: Float = -10
  /// Longest frame gap the clock follows. A longer gap means the timeline was
  /// paused (or the app was busy), so it is skipped rather than jumped over.
  static let maxStep: TimeInterval = 0.1

  private static let capacity = 512

  private var levels = [Float](repeating: 0, count: WaveformTimeline.capacity)
  private var source: ObjectIdentifier?
  private var lastDate: Date?
  /// Seconds of scrolling so far. Only advances while the recorder records.
  private var time: TimeInterval = 0
  /// Slots `0..<committed` have crossed the playhead and own a level.
  private var committed = 0
  /// Loudest level heard since the last slot crossed.
  private var pending: Float = 0

  func advance(recorder: SharedRef<AVAudioRecorder>?, at date: Date) {
    // No recorder: keep the last frame (before start, while stopping).
    guard let recorder else {
      lastDate = nil
      return
    }

    let id = ObjectIdentifier(recorder)
    if id != source {
      reset()
      source = id
    }

    let audio = recorder.ref
    guard audio.isRecording else {
      // Paused: freeze, and do not count the pause when recording resumes.
      lastDate = nil
      return
    }

    if let lastDate {
      let step = date.timeIntervalSince(lastDate)
      if step > 0, step <= Self.maxStep {
        time += step
      }
    }
    lastDate = date

    if audio.isMeteringEnabled {
      audio.updateMeters()
      pending = max(pending, Self.normalize(audio.averagePower(forChannel: 0)))
    }

    let due = Int(time / Self.interval)
    if due > committed {
      for slot in committed..<due {
        levels[slot % Self.capacity] = pending
      }
      committed = due
      pending = 0
    }
  }

  func draw(in context: inout GraphicsContext, size: CGSize, style: WaveformStyle) {
    let pitch = style.bar + style.gap
    guard pitch > 0, size.width > 0 else {
      return
    }

    let playhead = (size.width * Self.playhead).rounded()
    let mid = size.height / 2
    let low = min(style.bar * Self.minimum, style.height)
    let slots = time / Self.interval

    // Slot k crosses the playhead at (k + 1) * interval.
    let first = Int((slots - 1 - Double((playhead + style.bar) / pitch)).rounded(.down))
    let last = Int((slots - 1 + Double((size.width - playhead + style.bar) / pitch)).rounded(.up))
    guard first <= last else {
      return
    }

    for slot in first...last {
      let crossing = Double(slot + 1) * Self.interval
      let x = playhead - CGFloat(slots - Double(slot + 1)) * pitch

      var progress: CGFloat = 0
      var target = style.bar
      if slot >= 0, slot < committed {
        let age = min(max((time - crossing) / Self.grow, 0), 1)
        progress = CGFloat(1 - pow(1 - age, 3))
        let level = CGFloat(levels[slot % Self.capacity])
        target = low + (style.height - low) * level
      }

      let height = style.bar + (target - style.bar) * progress
      let rect = CGRect(
        x: x - style.bar / 2,
        y: mid - height / 2,
        width: style.bar,
        height: height
      )
      let path = Path(roundedRect: rect, cornerRadius: style.bar / 2, style: .circular)

      if progress < 1 {
        context.fill(path, with: .color(style.track))
      }
      if progress > 0 {
        context.fill(path, with: .color(style.tint.opacity(Double(progress))))
      }
    }
  }

  private func reset() {
    for index in levels.indices {
      levels[index] = 0
    }
    lastDate = nil
    time = 0
    committed = 0
    pending = 0
  }

  private static func normalize(_ decibels: Float) -> Float {
    guard decibels.isFinite else {
      return 0
    }
    let linear = min(max((decibels - quietest) / (loudest - quietest), 0), 1)
    return pow(linear, 1.8)
  }
}
