Pod::Spec.new do |s|
  s.name           = 'RelaxAudio'
  s.version        = '1.0.0'
  s.summary        = 'AirPlay button and speaker delay'
  s.description    = 'The system AirPlay picker, and how late the current speaker plays.'
  s.license        = { :type => 'MIT' }
  s.author         = 'Relax'
  s.homepage       = 'https://expo.dev'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }

  s.source_files = '**/*.{h,m,swift}'
end