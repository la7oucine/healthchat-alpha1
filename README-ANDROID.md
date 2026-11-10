# HealthChat Android Alpha 1

- Android app name: HealthChat
- Android package ID: `ma.upssa.healthchat`
- Version label: Alpha 1 (version code 1)
- Launcher icon: the website's `public/favicon.png`

## Build

Install Node.js and the Android build tools, then run:

```powershell
npm install
npx cap sync android
cd android
.\gradlew.bat assembleDebug
```

The debug APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`.

The APK never contains the Anthropic API key. To enable live AI, deploy this Node server over HTTPS with `ANTHROPIC_API_KEY` set on the server, then set `window.HEALTHCHAT_API_BASE_URL` in `public/api-config.js` to the backend origin (for example, `https://api.example.com`). Keep the Capacitor origin `https://localhost` in `CORS_ORIGINS`, sync the web files, and rebuild the APK. Chat and reports use the same configured backend.
