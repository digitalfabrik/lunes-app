import React
import UIKit

@objc(SceneDelegate)
class SceneDelegate: UIResponder, UIWindowSceneDelegate {
  var window: UIWindow?

  func scene(
    _ scene: UIScene,
    willConnectTo session: UISceneSession,
    options connectionOptions: UIScene.ConnectionOptions
  ) {
    guard let windowScene = scene as? UIWindowScene,
      let appDelegate = UIApplication.shared.delegate as? AppDelegate,
      let reactNativeFactory = appDelegate.reactNativeFactory
    else {
      assertionFailure("SceneDelegate needs a UIWindowScene and the AppDelegate's React Native factory to start")
      return
    }

    let window = UIWindow(windowScene: windowScene)
    self.window = window

    reactNativeFactory.startReactNative(
      withModuleName: "Lunes",
      in: window,
      launchOptions: launchOptions(from: connectionOptions)
    )
  }

  // Handles the custom lunes:// scheme, e.g. lunes://lunes.app/activation/<code>.
  func scene(_ scene: UIScene, openURLContexts urlContexts: Set<UIOpenURLContext>) {
    for urlContext in urlContexts {
      _ = RCTLinkingManager.application(UIApplication.shared, open: urlContext.url, options: [:])
    }
  }

  // Handles universal links, e.g. https://lunes.tuerantuer.org/activation/<code>.
  func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
    _ = RCTLinkingManager.application(
      UIApplication.shared,
      continue: userActivity,
      restorationHandler: { _ in }
    )
  }

  // Linking.getInitialURL reads the launch options, which the scene lifecycle no longer fills.
  // React Native expects the activity type and the hard-coded activity key for universal links.
  private func launchOptions(
    from connectionOptions: UIScene.ConnectionOptions
  ) -> [UIApplication.LaunchOptionsKey: Any] {
    var initialLaunchOptions: [UIApplication.LaunchOptionsKey: Any] = [:]

    if let url = connectionOptions.urlContexts.first?.url {
      initialLaunchOptions[.url] = url
    }
    if let userActivity = connectionOptions.userActivities.first,
      userActivity.activityType == NSUserActivityTypeBrowsingWeb
    {
      initialLaunchOptions[.userActivityDictionary] = [
        UIApplication.LaunchOptionsKey.userActivityType.rawValue: userActivity.activityType,
        "UIApplicationLaunchOptionsUserActivityKey": userActivity,
      ]
    }
    return initialLaunchOptions
  }
}
