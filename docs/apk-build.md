# Android APK build

Fintrack builds an installable APK with EAS Build. The repository is configured for it:

- `app.json` sets the Android package `com.fintrack.app`, adaptive icons, edge-to-edge,
  and the `fintrack` scheme.
- `eas.json` defines `development`, `preview`, and `production` profiles, all with
  `"buildType": "apk"`.
- `package.json` provides `npm run build:apk` and `npm run build:apk:preview`.

## Status in this environment

**No APK has been produced or verified here.** The build was not run because:

- No EAS account was logged in, and `eas init` requires one.
- `app.json` has an empty `extra.eas` object, so there is no Expo project ID yet.
- No Supabase project URL or anon key was supplied, so a build would ship an app that
  opens the setup screen.

Everything else is ready. Running the steps below produces the APK.

## 1. Prerequisites

- An Expo account: <https://expo.dev/signup>
- A Supabase project with the migrations applied and the two public values ready
- The repository installed locally (`npm install`)

## 2. Log in and link the project

```bash
npx eas login
npx eas init
```

`eas init` writes `extra.eas.projectId` into `app.json`. Commit that change; it is not a
secret. It also creates the project on Expo's servers if needed.

```bash
npx eas whoami      # confirms the account
```

## 3. Provide the environment variables

EAS builds do not read your local `.env`. Create the variables in the build environment:

```bash
npx eas env:create --name EXPO_PUBLIC_SUPABASE_URL \
  --value "https://YOUR_PROJECT_REF.supabase.co" \
  --environment production --visibility plaintext

npx eas env:create --name EXPO_PUBLIC_SUPABASE_ANON_KEY \
  --value "YOUR_ANON_KEY" \
  --environment production --visibility sensitive

npx eas env:create --name EXPO_PUBLIC_INVITE_EMAIL_ENABLED \
  --value "false" --environment production --visibility plaintext

npx eas env:create --name EXPO_PUBLIC_SUPPORT_EMAIL \
  --value "your-support@example.com" --environment production --visibility plaintext
```

Use the anon/publishable key only. A `service_role` key in a mobile build is a full
database compromise.

## 4. Run the checks first

```bash
npm run typecheck
npm test
npm run test:sql
```

Do not build from a red tree.

## 5. Build the APK

```bash
npm run build:apk
```

This is `eas build --platform android --profile production`. EAS will:

1. Ask to generate an Android keystore the first time. Let it; EAS stores it securely.
2. Upload the project and install dependencies in the cloud.
3. Bundle the JavaScript with the environment variables from step 3.
4. Return a build page with a download link when it finishes.

For an internal test build that does not auto-increment the version:

```bash
npm run build:apk:preview
```

## 6. Download and install

1. Open the build URL printed by EAS, or run `npx eas build:list`.
2. Download the `.apk` file (not an `.aab`; both profiles use APK).
3. Transfer it to the Android device and install it, allowing unknown sources for the
   file manager you use.
4. Launch Fintrack and sign in.

## 7. Verify the build honestly

An APK existing is not proof that it works. Check:

- [ ] The app opens to **Welcome**, not the setup screen. If it shows setup, the
      environment variables were missing at build time.
- [ ] Registration works against the Supabase project.
- [ ] The owner can create a space and a transaction.
- [ ] A second device signs in and sees the same ledger.
- [ ] The second account cannot edit the owner's transaction.
- [ ] Invitation links open the app, not a browser error page.
- [ ] Light, dark, and system themes survive a restart.

Record the build ID, APK size, Android version tested, and device model in your delivery
notes. Do not report a build as successful until these checks run on a real device.

## Signing and updates

- EAS manages the keystore unless you supply your own. Back it up; losing it blocks
  updates to the same package.
- `versionCode` starts at 1 and increments automatically in the production profile.
- This project does not configure OTA updates. A new APK is required for each release.

## Local build instead of EAS

If you prefer a local build, install the Android SDK and JDK 17+, then:

```bash
npx expo prebuild --platform android
cd android
./gradlew assembleRelease
```

The APK appears under `android/app/build/outputs/apk/release/`. You must sign it yourself
and you are responsible for keeping the keystore. The generated `android/` folder is
gitignored. EAS is the recommended path because it removes the toolchain requirement.
