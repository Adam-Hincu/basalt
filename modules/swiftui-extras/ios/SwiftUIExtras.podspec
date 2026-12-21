Pod::Spec.new do |s|
  s.name           = 'SwiftUIExtras'
  s.version        = '1.0.0'
  s.summary        = 'SwiftUI behaviours missing from Expo UI'
  s.description    = 'Zoom transitions for sheets, tap to dismiss the keyboard, and scroll-to-end tracking.'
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
