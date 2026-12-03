# DevTrellis Flutter companion

The Flutter client uses the same authenticated REST API as the web application. Access and refresh tokens are stored with flutter_secure_storage; the app retries an expired access token once through Supabase Auth refresh, then returns the user to sign-in if refresh fails.

## Run locally

From the repository root:

~~~bash
cd mobile
flutter pub get
flutter run \
  --dart-define=API_BASE_URL=http://10.0.2.2:3000 \
  --dart-define=SUPABASE_URL=https://YOUR-PROJECT.supabase.co \
  --dart-define=SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOUR_KEY
~~~

- Android emulator: 10.0.2.2 points to the host computer.
- Physical Android device: use the computer's LAN IP address for API_BASE_URL while both devices share a network.
- iOS simulator: use http://127.0.0.1:3000 for the API URL.
- Android cleartext HTTP is enabled only in the debug manifest. Release builds should use an HTTPS API origin.

## Build and verify

~~~bash
flutter analyze
flutter test
flutter build apk --release \
  --dart-define=API_BASE_URL=https://YOUR-APP.onrender.com \
  --dart-define=SUPABASE_URL=https://YOUR-PROJECT.supabase.co \
  --dart-define=SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOUR_KEY
~~~

The publishable key is designed for client use; never provide the Supabase service-role key to the Flutter app. The app retries one expired access token using the stored refresh token, then clears the session and requires sign-in if refresh fails. Submitted source is sent to the diagnostics API as text and is not executed by the server.
