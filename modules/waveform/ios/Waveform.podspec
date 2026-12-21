Pod::Spec.new do |s|
  s.name           = 'Waveform'
  s.version        = '1.0.0'
  s.summary        = 'Live recording waveform for Expo UI'
  s.description    = 'SwiftUI Canvas waveform that reads microphone levels straight from an expo-audio recorder.'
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

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end
