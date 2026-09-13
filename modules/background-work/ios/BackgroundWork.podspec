Pod::Spec.new do |s|
  s.name           = 'BackgroundWork'
  s.version        = '1.0.0'
  s.summary        = 'Continues a user-started generate job after leaving the app'
  s.description    = 'Thin Expo module for UIBackgroundTask and iOS 26 BGContinuedProcessingTask. There is no first-party Expo API for continued processing.'
  s.author         = ''
  s.homepage       = 'https://docs.expo.dev/modules/'
  s.platforms      = {
    :ios => '16.4',
    :tvos => '16.4'
  }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true
  s.frameworks     = 'BackgroundTasks'

  s.dependency 'ExpoModulesCore'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end
