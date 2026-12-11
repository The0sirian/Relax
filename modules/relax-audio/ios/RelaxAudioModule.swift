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

/// The system's AirPlay button. A mint circle with a black icon while sound goes over AirPlay,
/// like the other round buttons when they are on.
class RoutePickerView: ExpoView {
  private let picker = AVRoutePickerView()
  // our own circle: React Native manages the root view's background and corners itself
  private let circle = UIView()
  private let mint = UIColor(red: 0.14, green: 0.87, blue: 0.70, alpha: 1)
  private var routeObserver: NSObjectProtocol?

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    circle.isUserInteractionEnabled = false
    addSubview(circle)
    addSubview(picker)
    routeObserver = NotificationCenter.default.addObserver(
      forName: AVAudioSession.routeChangeNotification, object: nil, queue: .main
    ) { [weak self] _ in self?.showRoute() }
    showRoute()
  }

  deinit {
    if let routeObserver { NotificationCenter.default.removeObserver(routeObserver) }
  }

  private func showRoute() {
    let on = AVAudioSession.sharedInstance().currentRoute.outputs.contains { $0.portType == .airPlay }
    circle.backgroundColor = on ? mint : .clear
    picker.tintColor = on ? .black : UIColor(white: 0.56, alpha: 1)
    picker.activeTintColor = on ? .black : mint
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    circle.frame = bounds
    circle.layer.cornerRadius = bounds.height / 2
    picker.frame = bounds.insetBy(dx: 8, dy: 8)
  }
}
