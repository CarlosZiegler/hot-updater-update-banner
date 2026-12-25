import { useCallback, useSyncExternalStore } from "react";

import type { UpdateBannerApi, UpdateBannerState } from "./plugin.js";

/**
 * The instance `HotUpdater.init` returned with `updateBanner()` in `plugins`, or null where the
 * app never creates one (Expo Go, development builds, no client key). Only these two members
 * are used, so this package never loads `@hot-updater/react-native` itself.
 */
export type UpdateBannerHost = {
  readonly updateBanner: UpdateBannerApi;
  reload(): Promise<void>;
};

const NONE: UpdateBannerState = { staged: null, dismissed: false };
const subscribeNone = () => () => {};
const snapshotNone = () => NONE;

export type UseUpdateBanner = UpdateBannerState & {
  /** An update waits for a restart and the banner was not closed. */
  visible: boolean;
  dismiss(): void;
  /** Restarts into the staged update. A failed reload is logged; the next start applies it. */
  restart(): Promise<void>;
};

export function useUpdateBanner(hotUpdater: UpdateBannerHost | null | undefined): UseUpdateBanner {
  const api = hotUpdater?.updateBanner ?? null;
  const state = useSyncExternalStore(
    api ? api.subscribe : subscribeNone,
    api ? api.getSnapshot : snapshotNone,
    api ? api.getSnapshot : snapshotNone,
  );
  const dismiss = useCallback(() => api?.dismiss(), [api]);
  const restart = useCallback(async () => {
    if (!hotUpdater || !state.staged) return;
    try {
      await hotUpdater.reload();
    } catch (error) {
      console.warn("[hot-updater-update-banner] restart failed; the update starts next launch", error);
    }
  }, [hotUpdater, state.staged]);
  return { ...state, visible: state.staged !== null && !state.dismissed, dismiss, restart };
}
