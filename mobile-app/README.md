# HanziLane Mobile

HanziLane Mobile is an Expo Router client for the HanziLane server. Use the same account on the web and mobile apps. The reader loads each lesson when you open it, including the server’s word boundaries, contextual pinyin and definitions.

## Start locally

Use Node.js 22.18 or later. Start the web app from the repository root as described in [the web setup guide](../README.md). In a second terminal, run

```sh
cd mobile-app
npm ci
npm start
```

Expo Go tries the development computer's hostname on port 3000. If the API runs elsewhere, create a local `.env` in this directory before starting Expo. For example, for the standard Android emulator use

```dotenv
EXPO_PUBLIC_API_BASE_URL=http://10.0.2.2:3000
```

For a physical phone use a reachable server address on the same network. For release builds set the variable to the HTTPS origin of the deployed server. Omit the `/api` suffix. Restart Expo after changing the address. This variable is embedded in the bundle. Keep provider keys and server secrets on the backend.

## Reading and syncing

- Tap a word to see its meaning. Listen and Slow use device speech synthesis, which requires an available Chinese voice.
- Signed-in readers sync visible sections and explicitly finish a lesson. A section can count again after five minutes. If a write fails, the app retries and displays a manual retry button. Pending writes remain in memory until the app closes or you switch accounts.
- On iOS and Android the app saves the server session in SecureStore. The web preview keeps it in memory. An expired session clears the user’s local state and displays a sign-in notice.
- The public vocabulary catalog is cached separately and revalidated on demand. Personal reading statistics are fetched on screen focus. A network connection is required to start the app and open a new lesson.
- Generation uses the free tier and depends on the server’s AI configuration and daily limits. Profile counts generation requests across the account and separately lists up to 20 recent provider calls.

## Verify

```sh
npm run typecheck
npm test
npx expo export --platform android
```

The current client requests `/api/mobile/bootstrap?v=2`. Deploy the updated server before distributing the client. The unversioned endpoint continues to support older app versions.
