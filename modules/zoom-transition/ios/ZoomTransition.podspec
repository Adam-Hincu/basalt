Pod::Spec.new do |s|
  s.name           = 'ZoomTransition'
  s.version        = '1.0.0'
  s.summary        = 'Zoom transition for Expo UI sheets'
  s.description    = 'Lets a SwiftUI sheet grow out of the button that opens it.'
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
