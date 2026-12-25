---
name: hot-updater-update-banner
description: Add an "Update ready · Restart" banner for Hot Updater OTA updates to a React Native or Expo app with the hot-updater-update-banner package (client plugin updateBanner(), <UpdateBanner />, useUpdateBanner). Use when an app on Hot Updater should tell people a downloaded update waits for a restart, when replacing @ddedic/expo-fancy-ota-updates after a move from expo-updates/EAS Update to Hot Updater, or when theming or translating that banner.
---

# hot-updater-update-banner

The package adds three things to an app that already gets OTA updates from Hot Updater (`@hot-updater/react-native` 1.2 or later):

- `updateBanner()`: a Hot Updater client plugin. It listens for `onBundleDownloaded` and exposes `hotUpdater.updateBanner` (`isReady`, `getSnapshot`, `dismiss`, `subscribe`).
- `<UpdateBanner hotUpdater={…} />`: the floating card ("Update ready · Restart to apply changes · Restart · ✕").
- `useUpdateBanner(hotUpdater)`: `{ visible, staged, dismissed, restart, dismiss }`, for custom UI.

It never imports `@hot-updater/react-native` at runtime, so importing it in Expo Go is safe.

## Before you start

1. The app must already create its instance with `HotUpdater.init` and check for updates (`checkForUpdate` and then `updateBundle`). If it still uses `expo-updates`, migrate it to Hot Updater first. That is a separate task, and it needs a native rebuild.
2. Find where `HotUpdater.init` runs. It is often lazy, behind a check for Expo Go or the native module, in a file like `src/platform/runtime/ota-device.ts`. Read it before you change it.
3. Look for an existing OTA banner. Remove `@ddedic/expo-fancy-ota-updates`, which only works with `expo-updates`, and any hand-made banner, so that only one banner shows.
4. Keep the package manager and pin rules of the project. Many projects pin exact versions and quarantine new releases with `minimumReleaseAge`.

## Steps

1. **Install it**, pinning the version exactly: `pnpm add -E hot-updater-update-banner`. Don't add `@hot-updater/protocol` by hand when `@hot-updater/react-native` already brings it.
2. **Register the plugin** in the existing `HotUpdater.init`:
   ```ts
   import { updateBanner } from "hot-updater-update-banner";
   HotUpdater.init({ baseURL, requestHeaders, plugins: [insights(), updateBanner()] });
   ```
   Keep the plugins the app already passes.
3. **Expose the instance** to the UI. Where the instance is created lazily or not at all (Expo Go, `__DEV__`, no client key), export a getter that returns the instance or `null`. Type it as `UpdateBannerHost | null`. Never import `@hot-updater/react-native` at module top level only to get a type: use `import type`.
4. **Render one banner** at the root, after the navigator, so it floats over every screen:
   ```tsx
   <UpdateBanner
     hotUpdater={otaClient()}
     insets={useSafeAreaInsets()}
     offset={72} // above a bottom tab bar; 16 without one
     translations={{ title: t("otaUpdate.updateReady"), message: t("otaUpdate.restartToApply"), restart: t("otaUpdate.restartButton"), dismiss: t("common.dismiss") }}
     theme={{ background: colors.surface, title: colors.text, message: colors.textSecondary, actionBackground: colors.accent, actionText: colors.onAccent }}
   />
   ```
   - If the app blocks with a force-update screen (a store version gate), put the banner inside that gate, so it never floats over the blocking screen.
   - If the screen it sits on is not under the app's ThemeProvider, pass `colorScheme`.
5. **Copy:** user-facing text goes through the app's i18n catalogs, for every locale the app ships. `updateBannerTranslations` has `en`, `de`, `es`, `fr` and `pt-BR` to start from.
6. **Theme:** map the app's design tokens to the `theme` prop instead of hard-coding colors. Pass the app's icon component as `icon`.

## Rules

- A forced update (`shouldForceUpdate`) still reloads right away in the app's check code. The banner covers normal updates only.
- Don't add `expo-updates` back to show a banner.
- Don't persist "dismissed". The staged bundle starts at the next launch anyway, and a newer update shows the banner again.
- `updateBanner({ debug: true })` is only for trying the banner in a debug build. Remove it before you commit.

## Verify

- Type check and unit tests. A test can stage an update without a device:
  ```ts
  const store = createUpdateBannerStore();
  store.staged({ channel: "production", fromBundleId: "a", fromReleaseId: null, toBundleId: "b", toReleaseId: "r1", updateStrategy: "fingerprint", delivery: "patch", patchFallback: false });
  // <UpdateBanner hotUpdater={{ updateBanner: store.api, reload: vi.fn() }} />
  ```
- Bundle the app (`expo export`), so you know Metro resolves the package.
- On a device or simulator:
  1. Install a **release** build made with Hot Updater, on a test channel.
  2. Deploy a bundle to that channel (`hot-updater deploy -p ios -c <channel>`).
  3. Reopen the app. The banner should appear after the download.
  4. Tap **Restart**. The new bundle should run.
  5. Tap ✕. The banner should hide.
- Don't deploy to a production channel only to test the banner.
