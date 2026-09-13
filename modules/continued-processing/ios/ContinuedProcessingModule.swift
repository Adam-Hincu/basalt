import BackgroundTasks
import ExpoModulesCore
import UIKit

public class ContinuedProcessingModule: Module {
  private let schedulerQueue = DispatchQueue(label: "com.adamhincu.basalt.continued-processing")
  private let stateLock = NSLock()
  private var tasks: [String: Any] = [:]
  private var titles: [String: (String, String)] = [:]
  private var locks: [String: DispatchSemaphore] = [:]
  private var registered: Set<String> = []
  private var startWaits: [String: StartWait] = [:]

  public func definition() -> ModuleDefinition {
    Name("ContinuedProcessing")

    Events("onCancel")

    Function("isAvailable") {
      if #available(iOS 26.0, *) {
        return true
      }
      return false
    }

    Function("isRunning") { (id: String) in
      self.storedTask(for: id) != nil
    }

    Function("getActiveIds") { () -> [String] in
      self.activeIds()
    }

    AsyncFunction("start") { (id: String, title: String, subtitle: String, total: Int) in
      try await self.startTask(id: id, title: title, subtitle: subtitle, total: max(1, total))
    }

    AsyncFunction("update") { (id: String, completed: Int?, title: String?, subtitle: String?) in
      try self.updateTask(id: id, completed: completed, title: title, subtitle: subtitle)
    }

    AsyncFunction("complete") { (id: String, success: Bool) in
      self.finishTask(id: id, success: success)
    }
  }

  private func startTask(id: String, title: String, subtitle: String, total: Int) async throws {
    guard #available(iOS 26.0, *) else {
      throw UnavailableException()
    }

    let foreground = await MainActor.run {
      UIApplication.shared.applicationState == .active
    }
    if !foreground {
      throw NotForegroundException()
    }

    if continuedTask(for: id) != nil {
      try updateTask(id: id, completed: nil, title: title, subtitle: subtitle)
      return
    }

    let identifier = taskIdentifier(for: id)
    registerIfNeeded(id: id, identifier: identifier, total: total)

    let request = BGContinuedProcessingTaskRequest(
      identifier: identifier,
      title: title,
      subtitle: subtitle
    )

    do {
      try await MainActor.run {
        try BGTaskScheduler.shared.submit(request)
      }
    } catch {
      finishTask(id: id, success: false)
      throw SubmitException(error.localizedDescription)
    }

    rememberTitle(id: id, title: title, subtitle: subtitle)
    try await waitUntilRunning(id: id)
  }

  @available(iOS 26.0, *)
  private func registerIfNeeded(id: String, identifier: String, total: Int) {
    stateLock.lock()
    let already = registered.contains(identifier)
    stateLock.unlock()
    if already {
      return
    }

    let ok = BGTaskScheduler.shared.register(forTaskWithIdentifier: identifier, using: schedulerQueue) { task in
      guard let continued = task as? BGContinuedProcessingTask else {
        return
      }

      continued.progress.totalUnitCount = Int64(total)
      continued.progress.completedUnitCount = 0
      continued.expirationHandler = { [weak self] in
        self?.handleExpiration(id: id)
      }

      let lock = DispatchSemaphore(value: 0)
      self.stateLock.lock()
      let wait = self.startWaits.removeValue(forKey: id)
      if wait == nil && self.tasks[id] == nil {
        self.stateLock.unlock()
        continued.setTaskCompleted(success: false)
        return
      }
      self.tasks[id] = continued
      self.locks[id] = lock
      self.stateLock.unlock()
      wait?.resume()

      lock.wait()
    }

    stateLock.lock()
    registered.insert(identifier)
    stateLock.unlock()

    if !ok {
      return
    }
  }

  private func waitUntilRunning(id: String) async throws {
    if storedTask(for: id) != nil {
      return
    }

    try await withCheckedThrowingContinuation { (continuation: CheckedContinuation<Void, Error>) in
      let wait = StartWait(continuation: continuation)
      stateLock.lock()
      if tasks[id] != nil {
        stateLock.unlock()
        wait.resume()
        return
      }
      startWaits[id] = wait
      stateLock.unlock()

      schedulerQueue.asyncAfter(deadline: .now() + 10) { [weak self] in
        guard let self else {
          wait.resume(throwing: TimeoutException())
          return
        }
        if self.storedTask(for: id) != nil {
          wait.resume()
          return
        }
        self.finishTask(id: id, success: false)
        wait.resume(throwing: TimeoutException())
      }
    }
  }

  private func updateTask(id: String, completed: Int?, title: String?, subtitle: String?) throws {
    guard #available(iOS 26.0, *) else {
      throw UnavailableException()
    }
    guard let task = continuedTask(for: id) else {
      return
    }

    if let completed {
      let total = max(task.progress.totalUnitCount, 1)
      task.progress.completedUnitCount = Int64(min(max(0, completed), Int(total)))
    }

    stateLock.lock()
    var pair = titles[id] ?? ("", "")
    if let title {
      pair.0 = title
    }
    if let subtitle {
      pair.1 = subtitle
    }
    titles[id] = pair
    stateLock.unlock()

    task.updateTitle(pair.0, subtitle: pair.1)
  }

  private func finishTask(id: String, success: Bool) {
    stateLock.lock()
    let stored = tasks.removeValue(forKey: id)
    let lock = locks.removeValue(forKey: id)
    titles.removeValue(forKey: id)
    let wait = startWaits.removeValue(forKey: id)
    stateLock.unlock()

    wait?.resume(throwing: TimeoutException())

    if #available(iOS 26.0, *), let task = stored as? BGContinuedProcessingTask {
      task.setTaskCompleted(success: success)
    }
    lock?.signal()
  }

  private func handleExpiration(id: String) {
    DispatchQueue.main.async { [weak self] in
      self?.sendEvent("onCancel", ["id": id])
    }
    finishTask(id: id, success: false)
  }

  @available(iOS 26.0, *)
  private func continuedTask(for id: String) -> BGContinuedProcessingTask? {
    storedTask(for: id) as? BGContinuedProcessingTask
  }

  private func storedTask(for id: String) -> Any? {
    stateLock.lock()
    let stored = tasks[id]
    stateLock.unlock()
    return stored
  }

  private func rememberTitle(id: String, title: String, subtitle: String) {
    stateLock.lock()
    titles[id] = (title, subtitle)
    stateLock.unlock()
  }

  private func taskIdentifier(for id: String) -> String {
    let bundle = Bundle.main.bundleIdentifier ?? "com.adamhincu.basalt"
    let allowed = CharacterSet.alphanumerics.union(CharacterSet(charactersIn: "._-"))
    let suffix = id.unicodeScalars.map { allowed.contains($0) ? String($0) : "-" }.joined()
    return "\(bundle).task.\(suffix)"
  }

  private func activeIds() -> [String] {
    stateLock.lock()
    let ids = Array(tasks.keys)
    stateLock.unlock()
    return ids
  }
}

private final class StartWait {
  private let lock = NSLock()
  private var continuation: CheckedContinuation<Void, Error>?
  private var finished = false

  init(continuation: CheckedContinuation<Void, Error>) {
    self.continuation = continuation
  }

  func resume() {
    finish { continuation in
      continuation.resume()
    }
  }

  func resume(throwing error: Error) {
    finish { continuation in
      continuation.resume(throwing: error)
    }
  }

  private func finish(_ body: (CheckedContinuation<Void, Error>) -> Void) {
    lock.lock()
    defer { lock.unlock() }
    guard !finished, let continuation else {
      return
    }
    finished = true
    self.continuation = nil
    body(continuation)
  }
}
