// Browser deployments use the same origin for the UI and API routes.
// The native Android WebView needs the public backend URL explicitly.
// Never put ANTHROPIC_API_KEY in this file; it is included in the app bundle.
const isNativeHealthChat = Boolean(
  window.Capacitor &&
  typeof window.Capacitor.isNativePlatform === "function" &&
  window.Capacitor.isNativePlatform()
);
window.HEALTHCHAT_API_BASE_URL = isNativeHealthChat
  ? "https://healthchat-alpha1.onrender.com"
  : "";
