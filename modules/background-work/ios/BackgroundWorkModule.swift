import BackgroundTasks
import ExpoModulesCore
import UIKit

/// iOS 26 continued-processing identifier. Must match `BGTaskSchedulerPermittedIdentifiers` in app.json.
private let continuedTaskId = "com.adamhincu.basalt.generate"

public class BackgroundWorkModule: Module {
  private var uiTask = UIBackgroundTaskIdentifier.invalid
  private var continued: AnyObject?
  private var registered = false
  private var title = ""
  private var subtitle = ""
  private var completed: Int64 = 0
  private var total: Int64 = 100

  public func definition() -> ModuleDefinition {
    Name("BackgroundWork")

    Function("start") { (title: String, subtitle: String, userInitiated: Bool) in
      self.onMain {
        self.title = title
        self.subtitle = subtitle
        self.completed = 0
        self.total = 100
        self.beginUIBackgroundTask()
        if userInitiated {
          self.beginContinued()
        }
      }
    }

    Function("update") { (title: String, subtitle: String, completed: Double, total: Double) in
      self.onMain {
        self.title = title
        self.subtitle = subtitle
        self.total = Int64(max(1, total.rounded()))
        self.completed = Int64(min(Double(self.total), max(0, completed)).rounded())
        self.applyProgress()
      }
    }

    Function("end") { (success: Bool) in
      self.onMain {
        self.finish(success: success)
      }
    }
  }

  private func onMain(_ work: @escaping () -> Void) {
    if Thread.isMainThread {
      work()
    } else {
      DispatchQueue.main.async(execute: work)
    }
  }

  private func beginUIBackgroundTask() {
    if uiTask != .invalid {
      return
    }
    uiTask = UIApplication.shared.beginBackgroundTask(withName: "basalt-api.job") { [weak self] in
      self?.endUIBackgroundTask()
    }
  }

  private func endUIBackgroundTask() {
    guard uiTask != .invalid else {
      return
    }
    UIApplication.shared.endBackgroundTask(uiTask)
    uiTask = .invalid
  }

  private func beginContinued() {
    guard #available(iOS 26.0, *) else {
      return
    }
    if continued != nil {
      applyProgress()
      return
    }
    registerContinued()
    let request = BGContinuedProcessingTaskRequest(
      identifier: continuedTaskId,
      title: title,
      subtitle: subtitle
    )
    request.strategy = .queue
    try? BGTaskScheduler.shared.submit(request)
  }

  private func registerContinued() {
    guard #available(iOS 26.0, *) else {
      return
    }
    if registered {
      return
    }
    registered = BGTaskScheduler.shared.register(forTaskWithIdentifier: continuedTaskId, using: nil) { [weak self] task in
      guard let continued = task as? BGContinuedProcessingTask else {
        task.setTaskCompleted(success: false)
        return
      }
      self?.attachContinued(continued)
    }
  }

  @available(iOS 26.0, *)
  private func attachContinued(_ task: BGContinuedProcessingTask) {
    continued = task
    task.expirationHandler = { [weak self] in
      self?.continued = nil
    }
    applyProgress()
  }

  private func applyProgress() {
    guard #available(iOS 26.0, *) else {
      return
    }
    guard let task = continued as? BGContinuedProcessingTask else {
      return
    }
    task.progress.totalUnitCount = total
    task.progress.completedUnitCount = completed
    task.updateTitle(title, subtitle: subtitle)
  }

  private func finish(success: Bool) {
    if #available(iOS 26.0, *) {
      if let task = continued as? BGContinuedProcessingTask {
        task.setTaskCompleted(success: success)
      } else {
        BGTaskScheduler.shared.cancel(taskRequestWithIdentifier: continuedTaskId)
      }
      continued = nil
    }
    endUIBackgroundTask()
  }
}
