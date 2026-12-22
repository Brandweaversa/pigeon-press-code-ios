import type { CapacitorConfig } from "@capacitor/cli";

/**
 * Dot54 — Capacitor configuration for the iOS App Store wrapper.
 *
 * Boot flow: the WebView starts on the bundled bootstrap page (www/index.html)
 * — the same brand-green splash look — which probes the live Next.js app and
 * jumps there the moment it is reachable. If the device is offline (airplane
 * mode at launch), the bootstrap shows a branded "You're offline" state and
 * reconnects automatically when the network returns. All product logic,
 * styling and content stay in the web codebase — `npx cap sync` only refreshes
 * plugin bridges and assets.
 *
 * Change the bundle identifier here BEFORE generating the iOS project /
 * provisioning profile, and keep it consistent in App Store Connect.
 */
const config: CapacitorConfig = {
  appId: "za.co.pigeoncomms.dot54",
  appName: "Dot54",
  // www/ holds the offline-aware bootstrap page that bridges to the live site.
  webDir: "www",
  server: {
    // Hosts the bootstrap page may navigate to inside this WebView (the native
    // bridge stays attached, so SplashScreen.hide() and PushNotifications work
    // on the live site too). MUST match SERVER_URL in www/index.html.
    allowNavigation: ["pigeon-press-code-ios.vercel.app"],
  },
  ios: {
    // Solid brand background behind every webview viewport edge.
    backgroundColor: "#274540",
    contentInset: "never",
  },
  plugins: {
    SplashScreen: {
      // The bootstrap page and the web app both use the same brand colour, so
      // the native splash hands over invisibly. The site also calls
      // SplashScreen.hide() via the injected Capacitor bridge when ready.
      launchShowDuration: 3500,
      launchAutoHide: true,
      backgroundColor: "#274540",
      androidScaleType: "CENTER_CROP",
      fullScreen: true,
      useSpinner: false,
    },
    StatusBar: {
      // The app header is light glass — dark status bar text, no tinted bar.
      style: "DARK",
      overlaysWebView: false,
    },
  },
};

export default config;
