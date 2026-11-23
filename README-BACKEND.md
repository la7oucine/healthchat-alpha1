# Connect HealthChat to its AI backend

The API key belongs on the Node.js server, never in `public/` or inside the APK.

## Run the website locally

1. Create an Anthropic API key and add usage credits in the Anthropic Console.
2. Put the key in the project-root `.env` file as `ANTHROPIC_API_KEY=...`.
3. Run `npm start` and open `http://localhost:3000`.
4. Open `http://localhost:3000/api/health`. AI should show `"aiReady":true` and `"mode":"ai"`.

## Enable AI on Render and in the APK

1. Upload this project to the GitHub repository connected to the Render web service, then deploy the latest commit.
2. In Render's Environment settings, add `ANTHROPIC_API_KEY` as a **private environment variable**. Copy it directly from the provider's console; never add it to GitHub or `public/`.
3. Keep `MODEL=claude-sonnet-5` and `CORS_ORIGINS=https://localhost` for the Android WebView.
4. After deployment, open `https://healthchat-alpha1.onrender.com/api/health`. AI should show `"aiReady":true` and `"mode":"ai"`.
5. The website calls its own `/api` routes. The native app uses the Render URL from `public/api-config.js`. If the backend URL changes, update it there, then run `npm run android:sync` and rebuild the APK.

## Enable nearby doctor search

1. In Google Cloud, enable **Places API (New)** for your project and configure billing.
2. In Render's Environment settings, add `GOOGLE_MAPS_API_KEY` as a private environment variable. Restrict the key to Places API (New); never put it in GitHub or the APK.
3. Save and redeploy the service. `/api/health` will report `mapsReady:true` when the server can use the key.
4. Patients can tap **Use my location**. The app asks for GPS permission then and sends the coordinates only for that search. HealthChat does not store them.

Google Maps results are fetched for display only and are not added to the AI directory or stored by HealthChat.

## Patient profile and one-time GPS context

AI chat requests include the saved patient name, age, sex, and selected city so the assistant can personalize replies and filter the bundled doctor directory. The photo and full birth date stay on the device. Patients can choose **Share GPS with AI** in the chat attachment menu; that sends the current coordinates with the next AI message only. Coordinates are not saved in chat history or by the HealthChat server. The Nearby map tab is a separate Google Maps search.

If health reports `"aiReady":false`, the key is missing from Render or the service has not restarted after saving it. The health endpoint never returns the key itself. Chat and report requests use the same backend.
