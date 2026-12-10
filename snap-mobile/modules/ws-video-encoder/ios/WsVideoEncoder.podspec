Pod::Spec.new do |s|
  s.name           = 'WsVideoEncoder'
  s.version        = '1.0.0'
  s.summary        = 'WannaStar on-device video encoder'
  s.description    = 'Image frames to MP4 with optional source audio, and compact AAC audio extraction.'
  s.license        = 'UNLICENSED'
  s.author         = 'AprilSoom'
  s.homepage       = 'https://sumandshim.com'
  s.platforms      = { :ios => '15.1' }
  s.swift_version  = '5.4'
  s.source         = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
  s.source_files = "**/*.{h,m,swift}"
end
