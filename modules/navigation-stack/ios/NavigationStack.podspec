Pod::Spec.new do |s|
  s.name           = 'NavigationStack'
  s.version        = '1.0.0'
  s.summary        = 'SwiftUI NavigationStack for Expo UI'
  s.description    = 'Wraps Expo UI children in a SwiftUI NavigationStack with a JS-driven navigation bar and toolbar.'
  s.author         = ''
  s.homepage       = 'https://docs.expo.dev/modules/'
  s.platforms      = {
    :ios => '16.4',
    :tvos => '16.4'
  }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.dependency 'ExpoUI'

  # Swift/Objective-C compatibility
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end
