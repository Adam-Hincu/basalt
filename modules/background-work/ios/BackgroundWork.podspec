Pod::Spec.new do |s|
  s.name           = 'BackgroundWork'
  s.version        = '1.0.0'
  s.summary        = 'Keeps Basalt job processing running after leaving the app'
  s.description    = 'Starts a user-initiated continued processing task and a UIKit background task so generate can finish in the background.'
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
