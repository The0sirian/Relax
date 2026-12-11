import AVFoundation
import AVKit
import ExpoModulesCore

public class RelaxAudioModule: Module {
  public func definition() -> ModuleDefinition {
    Name("RelaxAudio")

    // Seconds between playing a sound and hearing it. AirPlay speakers report about two.
    Function("outputDelay") { () -> Double in
      let session = AVAudioSession.sharedInstance()
      return session.outputLatency + session.ioBufferDuration
    }

    View(RoutePickerView.self) {}
  }
}

/// The system's AirPlay button.
class RoutePickerView: ExpoView {
  private let picker = AVRoutePickerView()

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    picker.tintColor = UIColor(white: 0.56, alpha: 1)
    picker.activeTintColor = UIColor(red: 0.14, green: 0.87, blue: 0.70, alpha: 1)
    addSubview(picker)
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    picker.frame = bounds
  }
}