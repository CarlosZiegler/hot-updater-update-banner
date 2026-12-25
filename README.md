# hot-updater-update-banner

An **"Update ready · Restart"** banner for [Hot Updater](https://github.com/gronxb/hot-updater) over-the-air updates in React Native and Expo apps.

Hot Updater downloads an update in the background and starts it at the next launch. This package tells the person an update is waiting and lets them restart into it now:

- a Hot Updater **client plugin**, `updateBanner()`, that listens for `onBundleDownloaded`;
- an `<UpdateBanner />` component (light and dark themes, i18n, large-text layout, screen-reader announcement, reduced motion);
- a `useUpdateBanner()` hook, for your own UI.

It has no runtime dependencies besides React and React Native, and it never loads `@hot-updater/react-native` itself, so importing it is safe in Expo Go.

## Install

```sh
pnpm add hot-updater-update-banner
```

Peer dependencies: `react`, `react-native`, and `@hot-updater/protocol` (installed with `@hot-updater/react-native` 1.2 or later).

## Use

**1. Add the plugin where you create the HotUpdater instance.**

```ts title="src/ota.ts"
import { HotUpdater, insights } from "@hot-updater/react-native";
import { updateBanner } from "hot-updater-update-banner";

export const hotUpdater = HotUpdater.init({
  baseURL: "https://updates.example.com",
  requestHeaders: { "x-api-key": process.env.EXPO_PUBLIC_HOT_UPDATER_API_KEY! },
  plugins: [insights(), updateBanner()],
});

// Check once per launch; a downloaded bundle waits for a restart.
export async function checkForOtaUpdate() {
  const update = await hotUpdater.checkForUpdate({ updateStrategy: "fingerprint" });
  if (!update) return;
  await update.updateBundle();
  if (update.shouldForceUpdate) await hotUpdater.reload();
}
```

**2. Render the banner once, at the root, over your navigation.**

```tsx title="app/_layout.tsx"
import { UpdateBanner } from "hot-updater-update-banner";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { hotUpdater } from "../src/ota";

export default function RootLayout() {
  const insets = useSafeAreaInsets();
  return (
    <>
      <Stack />
      <UpdateBanner hotUpdater={hotUpdater} insets={insets} offset={72} />
    </>
  );
}
```

`offset` is the distance from the edge on top of the safe-area inset: `72` keeps a bottom banner above a tab bar.

### Expo Go and development builds

`@hot-updater/react-native` throws when its native module is missing (Expo Go). Create the instance only where it exists and pass `null` elsewhere; the banner then renders nothing:

```ts
import { TurboModuleRegistry } from "react-native";
import { updateBanner, type UpdateBannerHost } from "hot-updater-update-banner";

export function createHotUpdater(): UpdateBannerHost | null {
  if (__DEV__ || TurboModuleRegistry.get("HotUpdater") == null) return null;
  const { HotUpdater } = require("@hot-updater/react-native");
  return HotUpdater.init({ baseURL, requestHeaders, plugins: [updateBanner()] });
}
```

The plugin stays quiet in debug builds unless you pass `updateBanner({ debug: true })`.

## Props

| Prop | Type | Default | |
| --- | --- | --- | --- |
| `hotUpdater` | instance or `null` | | The instance with `updateBanner()` in its plugins. |
| `translations` | `Partial<UpdateBannerTranslations>` | English | `title`, `message`, `restart`, `dismiss` (spoken label of ✕). |
| `theme` | `Partial<UpdateBannerTheme>` | light or dark | Colors and radii over the default of the scheme. |
| `colorScheme` | `"light" \| "dark"` | system | Forces a scheme. |
| `position` | `"top" \| "bottom"` | `"bottom"` | The edge the banner floats at. |
| `offset` | `number` | `16` | Distance from that edge on top of `insets`. |
| `insets` | `{ top, bottom, left, right }` | `0` | Safe-area insets. |
| `icon` | `ReactNode \| null` | `↑` | Your icon; `null` hides it. |
| `onRestart`, `onDismiss` | `() => void` | | Called before the restart or on close, e.g. for analytics. |
| `style` | `ViewStyle` | | Extra style for the card. |
| `testID` | `string` | `"update-banner"` | The buttons get `-restart` and `-dismiss`. |

## Translations

Built-in copy for `en`, `de`, `es`, `fr` and `pt-BR`:

```tsx
import { UpdateBanner, updateBannerTranslations } from "hot-updater-update-banner";

<UpdateBanner hotUpdater={hotUpdater} translations={updateBannerTranslations["pt-BR"]} />;
```

Or pass your own strings from your i18n library: `translations={{ title: t("ota.ready"), message: t("ota.restart"), restart: t("ota.restartButton"), dismiss: t("common.close") }}`.

## Theme

```tsx
<UpdateBanner
  hotUpdater={hotUpdater}
  theme={{ background: colors.surface, title: colors.text, message: colors.textSecondary, actionBackground: colors.accent, actionText: colors.onAccent, radius: 20 }}
  icon={<Icon name="arrow-up-circle" color={colors.accent} />}
/>
```

`UpdateBannerTheme` fields: `background`, `border`, `title`, `message`, `iconBackground`, `icon`, `actionBackground`, `actionText`, `dismiss`, `shadow`, `radius`, `actionRadius`.

## Your own UI

```tsx
import { useUpdateBanner } from "hot-updater-update-banner";

function UpdateRow() {
  const { visible, staged, restart, dismiss } = useUpdateBanner(hotUpdater);
  if (!visible) return null;
  return <Button title={`Restart for update ${staged?.releaseId}`} onPress={restart} />;
}
```

Outside React: `hotUpdater.updateBanner.isReady()`, `.getSnapshot()`, `.dismiss()` and `.subscribe(listener)`.

## How it works

- Hot Updater calls the plugin's `onBundleDownloaded` after it downloaded, verified and staged a bundle. The banner shows from then on.
- **Restart** calls `hotUpdater.reload()`, which starts the staged bundle. A failed reload is logged, and the next launch starts the update anyway.
- **✕** hides the banner for this staged update. A newer one shows it again. A new release of the bundle the app already runs is adopted without a download, so it never shows the banner.
- Nothing is stored: after a restart the update is running, and the banner has nothing to say.

## Credits

The banner's idea and copy follow [`@ddedic/expo-fancy-ota-updates`](https://github.com/ddedic/expo-fancy-ota-updates) (MIT), which does the same for `expo-updates` and EAS Update. Use that package with EAS Update, and this one with Hot Updater.

## For coding agents

[`skills/hot-updater-update-banner/SKILL.md`](skills/hot-updater-update-banner/SKILL.md) tells an agent how to add the banner to an app.

## License

MIT
