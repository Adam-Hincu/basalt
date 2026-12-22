Pod::Spec.new do |s|
  s.name           = 'NativeWindow'
  s.version        = '1.0.0'
  s.summary        = 'Facts about the window that React Native does not expose'
  s.description    = 'Corner radius of the physical display, and dismissing the keyboard of a SwiftUI field.'
  s.author         = ''
  s.homepage       = 'https://docs.expo.dev/modules/'
  s.platforms      = {
    :ios => '16.4'
  }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end
