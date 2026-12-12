# Installation

Fintrack is an Expo/React Native app. There are three ways to run it, in increasing
order of realism.

## Requirements

| Tool | Version | Notes |
| --- | --- | --- |
| Node.js | 20 or newer | 22 LTS recommended |
| npm | 10 or newer | Bundled with Node |
| Android device or emulator | Android 8+ | The app targets modern Android |
| Expo Go | Latest | Only for the quick-start path |
| Supabase project | — | See [supabase-setup.md](supabase-setup.md) |

You do **not** need Docker, Java, or the Android SDK for Expo Go or a cloud EAS build.
Those are only needed for a local native build.

## 1. Install and configure

```bash
npm install
cp .env.example .env
```

Edit `.env`:

```dotenv
EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=YOUR_ANON_KEY
EXPO_PUBLIC_INVITE_EMAIL_ENABLED=false
EXPO_PUBLIC_SUPPORT_EMAIL=your-support@example.com
```

The migrations must already be applied; see [supabase-setup.md](supabase-setup.md).
Without these values the app opens a setup screen that explains what is missing instead
of crashing.

## 2. Run on Android

### Option A — Expo Go (fastest)

```bash
npx expo start
```

1. Install **Expo Go** from the Play Store.
2. Put the phone and computer on the same Wi-Fi.
3. Scan the QR code from the terminal.
4. Press `a` to open an emulator instead, if one is running.

Expo Go is fine for most screens. Custom-scheme deep links and the invitation flow are
more reliable in a development build.

### Option B — Development build

```bash
npx expo run:android
```

This compiles a native debug app and installs it over USB. It requires the Android SDK
and a connected device or running emulator. Use this when testing deep links, the
date picker, or anything that behaves differently outside Expo Go.

### Option C — Web preview

```bash
npx expo start --web
```

Useful for layout work. The Android target is the primary target; the web build is a
convenience.

## 3. Install a built APK

When you have an APK file (from EAS or a local build):

1. Copy the APK to the phone or download it there.
2. Allow installation from the file manager when Android asks.
3. Open the APK and confirm the install.
4. Launch **Fintrack** from the launcher.

If Android blocks the install, it is usually because the APK came from an unknown
source. Enable **Install unknown apps** for that file manager under
**Settings → Apps → Special access**.

The build must have been produced with `EXPO_PUBLIC_SUPABASE_URL` and
`EXPO_PUBLIC_SUPABASE_ANON_KEY` present in the build environment. Values are compiled
into the JavaScript bundle. An APK built without them opens the setup screen, which is
intentional.

## 4. First run

The first launch needs an internet connection.

1. The app opens on **Welcome**.
2. Register the owner account (Bim).
3. Create the shared space and let the default categories seed.
4. Invite the second person from **Settings → Shared Space**.
5. Send them the link. It expires and works once.
6. They install Fintrack, register with the invited email, open the link, and accept.

Both phones now share one ledger. Each person can add and edit their own transactions;
neither can change the other's.

## Troubleshooting

**"The app is not configured"**
`.env` is missing, still has placeholder values, or Expo was not restarted. Stop the
dev server, check the file, and run `npx expo start -c` to clear the bundler cache.

**Login fails immediately**
Check the Supabase URL and anon key. A trailing slash or a `service_role` key will fail.
Confirm the migrations ran, so the `profiles` table exists.

**Registration says invitation-only**
That is the intended rule for every account after the first. The owner must create an
invitation for the exact email being used.

**Invitation link does nothing**
Install a development build or an APK, not Expo Go, and confirm `fintrack://auth-callback`
is in Supabase's redirect allow-list.

**"Network request failed"**
The device has no connection, or the Supabase project is paused. Free projects pause
after a week of inactivity; resume it in the dashboard.

**APK installs but shows the setup screen**
The build environment was missing the two `EXPO_PUBLIC_SUPABASE_*` variables. Rebuild
with them set; see [apk-build.md](apk-build.md).

**Emulator cannot reach the dev server**
Press `a` in the Expo terminal to let it set up the port forward, or run
`adb reverse tcp:8081 tcp:8081`.
