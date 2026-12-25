// Type-level check, never bundled: the instance Hot Updater returns with this plugin is an
// UpdateBannerHost, so `<UpdateBanner hotUpdater={hotUpdater} />` needs no cast.
import type { HotUpdater } from "@hot-updater/react-native";

import type { updateBanner } from "./plugin.js";
import type { UpdateBannerHost } from "./use-update-banner.js";

type Instance = ReturnType<
  typeof HotUpdater.init<readonly [ReturnType<typeof updateBanner>]>
>;
export const host = null as unknown as Instance satisfies UpdateBannerHost;
