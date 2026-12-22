"use client";

import { Capacitor } from "@capacitor/core";
import { api } from "@/lib/api";

/** Browser/OS support states for system (Web Push) notifications. */
export type PushState = "unsupported" | "denied" | "on" | "off";

/** localStorage key for the APNs device token once the iOS shell registered. */
const APNS_TOKEN_KEY = "dot54.apns-token";

/** Running inside the Capacitor iOS/Android shell (not a plain browser)? */
export function isNativeShell(): boolean {
  return Capacitor.isNativePlatform();
}

function getStoredApnsToken(): string | null {
  try {
    return localStorage.getItem(APNS_TOKEN_KEY);
  } catch {
    return null;
  }
}

function setStoredApnsToken(token: string | null) {
  try {
    if (token) localStorage.setItem(APNS_TOKEN_KEY, token);
    else localStorage.removeItem(APNS_TOKEN_KEY);
  } catch {
    // private browsing — the token just won't be remembered locally
  }
}

/** Native shell (iOS): current permission + whether the APNs token reached the
 *  server. The plugin must be imported dynamically so the web bundle never
 *  loads native-only code paths. */
async function getPushStateNative(): Promise<PushState> {
  try {
    const { PushNotifications } = await import("@capacitor/push-notifications");
    const { checkPermissions } = PushNotifications;
    const state = await checkPermissions();
    if (state.receive === "denied") return "denied";
    if (state.receive !== "granted") return "off";
    return getStoredApnsToken() ? "on" : "off";
  } catch {
    return "unsupported";
  }
}

/** Current push status on this device. "unsupported" covers browsers without
 *  Web Push (e.g. iOS Safari unless the PWA was installed on iOS 16.4+).
 *  Inside the iOS shell this reads the native permission instead. */
export async function getPushState(): Promise<PushState> {
  if (typeof window === "undefined") return "unsupported";
  if (isNativeShell()) return getPushStateNative();
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
    return "unsupported";
  }
  if (Notification.permission === "denied") return "denied";
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = reg ? await reg.pushManager.getSubscription() : null;
    return sub ? "on" : "off";
  } catch {
    return "off";
  }
}

function urlB64ToUint8Array(b64: string) {
  const padding = "=".repeat((4 - (b64.length % 4)) % 4);
  const base64 = (b64 + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

/** Native shell (iOS): ask for notification permission, register with APNs and
 *  hand the device token to the server. Resolves once the token is stored. */
async function enablePushNative(): Promise<void> {
  const { PushNotifications } = await import("@capacitor/push-notifications");
  const { requestPermissions, register, addListener, removeAllListeners } = PushNotifications;

  const { receive } = await requestPermissions();
  if (receive !== "granted") throw new Error("Notification permission was not granted.");

  const token = await new Promise<string>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error("The device did not return a push token in time — try again later.")),
      15000
    );
    addListener("registration", (t) => {
      clearTimeout(timer);
      resolve(t.value);
    });
    addListener("registrationError", (e) => {
      clearTimeout(timer);
      reject(new Error(e.error || "Push registration failed on this device."));
    });
    void register().catch((err) => {
      clearTimeout(timer);
      reject(err instanceof Error ? err : new Error("Push registration failed."));
    });
  });

  // Server keeps the token (stored as apns://<token>) for when APNs sending is
  // switched on; see docs/app-store/PLAYBOOK.md → "Push notifications".
  await api("/api/push", {
    method: "POST",
    body: JSON.stringify({ platform: "apns", token }),
  });
  setStoredApnsToken(token);
  removeAllListeners();
}

/** Ask permission, subscribe this device and store the subscription on the
 *  server. Must be called from a user gesture (Android requires one). In the
 *  iOS shell the same toggle drives the native APNs registration. */
export async function enablePush(): Promise<void> {
  if (isNativeShell()) return enablePushNative();
  const permission = await Notification.requestPermission();
  if (permission !== "granted") throw new Error("Notification permission was not granted.");
  const reg = (await navigator.serviceWorker.getRegistration()) || (await navigator.serviceWorker.ready);
  if (!reg) throw new Error("The app is still loading its service worker — try again in a moment.");
  const { publicKey } = await api<{ publicKey: string }>("/api/push");
  const sub = await reg.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlB64ToUint8Array(publicKey),
  });
  const s = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } };
  await api("/api/push", { method: "POST", body: JSON.stringify({ endpoint: s.endpoint, keys: s.keys }) });
}

/** Native shell (iOS): tell the server to forget this device's APNs token. */
async function disablePushNative(): Promise<void> {
  const { PushNotifications } = await import("@capacitor/push-notifications");
  const token = getStoredApnsToken();
  if (token) {
    await api("/api/push", { method: "DELETE", body: JSON.stringify({ endpoint: `apns://${token}` }) }).catch(
      () => {}
    );
  }
  try {
    PushNotifications.removeAllListeners();
  } catch {
    // plugin unavailable — nothing to tear down
  }
  setStoredApnsToken(null);
}

/** Unsubscribe this device (browser + server) and stop system notifications. */
export async function disablePush(): Promise<void> {
  if (isNativeShell()) return disablePushNative();
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = reg ? await reg.pushManager.getSubscription() : null;
  if (!sub) return;
  const s = sub.toJSON() as { endpoint?: string };
  if (s.endpoint) {
    await api("/api/push", { method: "DELETE", body: JSON.stringify({ endpoint: s.endpoint }) }).catch(() => {});
  }
  await sub.unsubscribe();
}
