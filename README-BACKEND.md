# Connect HealthChat to its AI backend

The API key belongs on the Node.js server, never in `public/` or inside the APK.

## Run the website locally

1. Create an Anthropic API key and add usage credits in the Anthropic Console.
2. Put the key in the project-root `.env` file as `ANTHROPIC_API_KEY=...`.
3. Run `npm start` and open `http://localhost:3000`.

## Enable AI in the APK

1. Deploy this Node.js project on a host with a public HTTPS address.
2. Add `ANTHROPIC_API_KEY` as a private environment variable on that host. Set `MODEL=claude-sonnet-5` if needed.
3. Allow the app origin by setting `CORS_ORIGINS=https://localhost` on the host.
4. Set `window.HEALTHCHAT_API_BASE_URL` in `public/api-config.js` to the backend origin only, such as `https://healthchat-api.example.com` (no `/api` suffix).
5. Run `npm run android:sync`, then build a new APK with `npm run android:apk`.

Chat and report requests use the configured backend. Leaving the URL blank keeps the native app in demo mode.
