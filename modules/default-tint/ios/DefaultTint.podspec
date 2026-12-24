Pod::Spec.new do |s|
  s.name           = 'DefaultTint'
  s.version        = '1.0.0'
  s.summary        = 'Resets an inherited tint in Expo UI'
  s.description    = 'SwiftUI modifier that gives a view the system tint again, inside a view with one of its own.'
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
