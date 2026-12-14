# Android Alpha — build, install and update

The Android app is a thin Capacitor shell around the production web build. The
game is packaged inside the APK (`assets/public/`), so it starts without a
server, without the Freebuff preview proxy and without Internet access for every
existing single-player feature.

- Application ID: `com.thevikingoftheweb.jadedynasties`
- Version name: `0.1.17-alpha.1`
- Version code: `2`
- Minimum Android: 6.0 (API 23), target API 35
- Permissions: `INTERNET` only (Capacitor's own receiver permission is added by
  the library; no storage, location, camera or notification permission)

## PACK 07C3 does not change the APK

The reserved warehouses of PACK 07C3 are files and bindings only. No level is
unlocked, no runtime asset changes and the app version stays `0.1.17-alpha.1`
with version code 2, so Alpha 002 remains the current build. A new APK is built
only when the phone test reports a defect, with the version code raised and the
same key.

## Build

Requirements, all outside the repository:

- JDK 21 (`JAVA_HOME`)
- Android SDK with build-tools 35.0.0 and platform android-35 (`ANDROID_HOME`)
- Node 20+ and `npm install`

```bash
npm run android:apk     # build:alpha + cap sync + gradlew assembleRelease
```

The APK lands in `android/app/build/outputs/apk/release/app-release.apk`.
Verify it before installing:

```bash
$ANDROID_HOME/build-tools/35.0.0/apksigner verify --print-certs \
  android/app/build/outputs/apk/release/app-release.apk
```

`npm run build:alpha` sets `VITE_ALPHA=1`, which includes the **Diagnostica**
section in Settings. Without that flag the section and its report code are
compiled out, so the commercial build has no entry point to it.

## Signing key

The Alpha uses one stable test key:

- Keystore: `.keys/jade-alpha.keystore`, alias `jade-alpha`
- Passwords: `.keys/keystore.properties`
- Both are listed in `.gitignore` and must never be committed or pasted in a
  chat. `android/app/build.gradle` reads the properties file; when it is absent
  the release build stays unsigned instead of failing.
- **Back up both files now.** Losing the key means every later APK has a
  different signer, Android refuses the update and the player must uninstall,
  which deletes IndexedDB saves.
- Valid for 10,000 days. It is a test key: replace it before any store release,
  and never publish it.

### Keystore recovery

The key lives only in `.keys/` inside the development environment, and that
folder is gitignored. If the environment is replaced, the key is gone unless a
copy exists outside it.

1. Make a copy now: `zip -j jade-alpha-keystore-backup.zip .keys/jade-alpha.keystore .keys/keystore.properties`.
   The archive holds the key **and its passwords in clear text**: keep it in a
   password manager or a private drive, never in the repository or a chat.
2. To restore, put both files back in `.keys/` at the project root. Gradle reads
   them from there and the release build signs again.
3. Check that the restored key is the same one: `keytool -list -v -keystore
   .keys/jade-alpha.keystore -alias jade-alpha` must print the certificate
   SHA-256 recorded at the Alpha 002 build, which starts with
   `2C:4B:8F:12:B4:45:47:E9` and ends with `C2:12:67:45:0A`. A different
   fingerprint means Android will refuse the update over the installed app.
   The full value was not re-read after the environment restore: `keytool` and
   the JDK were gone from this machine, so compare it on the next build.
4. If the key is lost, the only way forward is a new key and a new application
   ID, or an uninstall that deletes the IndexedDB saves. Export a save from
   Settings before any risky change.

A copy of the current key is in `downloads/jade-alpha-keystore-backup.zip`
(3,105 bytes, SHA-256 `798528c3455b91774f44682913db243cb28af7f2e7127014ff5e8cc853ee5d3c`).
`downloads/` is gitignored, so the archive never enters a commit; move it out of
the workspace and delete it there once it is stored safely.

## Install the first time

1. Copy `jade-dynasties-android-alpha-002.apk` to the phone.
2. Open it and allow "Install unknown apps" for the file manager or browser.
3. Accept the Play Protect prompt for an app from an unknown source.
4. The game appears as **Jade Dynasties**.

Over USB, `adb install jade-dynasties-android-alpha-002.apk` works too.

## Update to a new build

1. Raise `versionCode` by one in `version.json` (and set the new versionName).
2. Keep the same application ID and the same `.keys/` keystore.
3. Build, verify the signature and copy the APK to the phone.
4. Install it over the old version. Do **not** uninstall first.

Android replaces the app in place: IndexedDB, the main save slot, the backup
slot and the exported files stay. A save migration runs when the save schema
changes; export a save from Settings before a large update as a second safety
net.

## What suspends and what continues

- The renderer is stopped when the app goes to the background (`loop.sleep`)
  and the game is saved at that moment.
- On return, offline production is applied with the same 4-hour cap used when
  loading a save, and the return summary appears.
- The back button closes the open panel, dialog, build mode or selection first;
  with nothing open it sends the app to the background instead of closing it.
  A city event that requires a choice is never skipped by the back button.

## Limits of this build

- It was compiled, signed and inspected in this environment. No Android
  emulator or physical phone was available here, so installation, touch feel,
  notch handling, real FPS, RAM, battery, heat and start time are **not
  measured**. Use the Diagnostica panel on the phone and export its report.
- The icon and splash are provisional and drawn from shapes (`scripts/android-art.mjs`
  regenerates them).
- The web build has no ads, purchases, multiplayer or analytics; the Android
  build adds none.
