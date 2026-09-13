import ExpoModulesCore

final class UnavailableException: Exception {
  override var reason: String {
    "Continued processing requires iOS 26 or later"
  }
}

final class NotForegroundException: Exception {
  override var reason: String {
    "Continued processing must start from a foreground user action"
  }
}

final class TimeoutException: Exception {
  override var reason: String {
    "Continued processing task did not start in time"
  }
}

final class SubmitException: GenericException<String> {
  override var reason: String {
    "Could not submit continued processing task: \(param)"
  }
}
