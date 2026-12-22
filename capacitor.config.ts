import type { CapacitorConfig } from "@capacitor/cli";

/**
 * Dot54 — Capacitor configuration for the iOS App Store wrapper.
 *
 * The native shell simply loads the live Next.js app (the same URL readers
 * use in the browser). All product logic, styling and content stay in the
 * web codebase — `npx cap sync` only refreshes plugin bridges and assets.
 *
 * Change the bundle identifier here BEFORE generating the iOS project /
 * provisioning profile, and keep it consistent in App Store Connect.
 */
const config: CapacitorConfig = {
  appId: "za.co.pigeoncomms.dot54",
  appName: "Dot54",
  // www/ only holds an offline fallback page; the real app is loaded from
  // `server.url` below.
  webDir: "www",
  server: {
    // The production deployment. For a local test against `npm run dev`,
    // override temporarily with http://<your-lan-ip>:3000 (plus cleartext).
    url: process.env.DOT54_SERVER_URL || "https://pac.pigeoncomms.co.za",
  },
  ios: {
    // Solid brand background behind every webview viewport edge.
    backgroundColor: "#274540",
    contentInset: "never",
  },
  plugins: {
    SplashScreen: {
      // The web app shows its own branded splash for ~4s; the native splash
      // auto-hides at 3.5s so the two hand over invisibly (same brand
      // colour). The site also calls SplashScreen.hide() via the injected
      // Capacitor bridge when it is ready, whichever comes first.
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
