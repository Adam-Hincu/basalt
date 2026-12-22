Pod::Spec.new do |s|
  s.name           = 'ProgressiveBlur'
  s.version        = '1.0.0'
  s.summary        = 'Blur that grows toward the top or bottom edge'
  s.description    = 'Stacked UIVisualEffectViews with gradient masks, for content that scrolls behind a floating bar.'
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

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end
