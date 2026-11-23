// Restores a Room-backed copy of localStorage before the app scripts start,
// then mirrors later writes to keep chat/profile data available offline.
(async function () {
  "use strict";

  const native = window.Capacitor;
  let store = null;
  if (native && typeof native.isNativePlatform === "function" && native.isNativePlatform() &&
      typeof native.isPluginAvailable === "function" && native.isPluginAvailable("HealthChatStorage") &&
      typeof native.registerPlugin === "function") {
    store = native.registerPlugin("HealthChatStorage");
  }
  if (native && typeof native.isNativePlatform === "function" && native.isNativePlatform() &&
      typeof native.isPluginAvailable === "function" && native.isPluginAvailable("HealthChatNative") &&
      typeof native.registerPlugin === "function") {
    window.HealthChatNative = native.registerPlugin("HealthChatNative");
  }

  if (store) {
    const originalSet = Storage.prototype.setItem;
    const originalRemove = Storage.prototype.removeItem;
    const originalClear = Storage.prototype.clear;
    try {
      const result = await store.loadAll();
      const saved = result && result.items && typeof result.items === "object" ? result.items : {};
      for (const [key, value] of Object.entries(saved)) {
        if (window.localStorage.getItem(key) === null && typeof value === "string") {
          originalSet.call(window.localStorage, key, value);
        }
      }
      for (let index = 0; index < window.localStorage.length; index += 1) {
        const key = window.localStorage.key(index);
        if (key !== null) store.put({ key, value: window.localStorage.getItem(key) || "" }).catch(() => {});
      }
    } catch (_) {
      // The browser storage copy remains available if Room can't be read.
    }

    Storage.prototype.setItem = function (key, value) {
      originalSet.call(this, key, value);
      if (this === window.localStorage) store.put({ key: String(key), value: String(value) }).catch(() => {});
    };
    Storage.prototype.removeItem = function (key) {
      originalRemove.call(this, key);
      if (this === window.localStorage) store.remove({ key: String(key) }).catch(() => {});
    };
    Storage.prototype.clear = function () {
      originalClear.call(this);
      if (this === window.localStorage) store.clear().catch(() => {});
    };
  }

  const scripts = [
    "api-config.js?v=web-wrapper-2",
    "i18n.js?v=ai-profile-gps-tabs-2",
    "script.js?v=chat-gps-removed-map-range-3",
    "doctors.js?v=doctor-nearby-1",
    "features.js?v=chat-gps-removed-map-range-3",
    "media.js?v=web-wrapper-2"
  ];
  for (const src of scripts) {
    await new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = src;
      script.onload = resolve;
      script.onerror = () => reject(new Error("Could not load app script: " + src));
      document.body.appendChild(script);
    });
  }
})();
