import type {
  BundleDownloadedInfo,
  HotUpdaterClientContext,
  HotUpdaterClientPlugin,
} from "@hot-updater/protocol";

/** A bundle the SDK downloaded and staged: it becomes active at the next start. */
export type StagedUpdate = {
  /** The Release the Console shows, or null when the Release has no id yet. */
  releaseId: string | null;
  /** The staged artifact. */
  bundleId: string;
  channel: string;
  /** How it arrived: a bsdiff `patch`, changed files (`manifest`) or the full `archive`. */
  delivery: BundleDownloadedInfo["delivery"];
  /** `context.now()` when the download finished, in milliseconds since the epoch. */
  stagedAt: number;
};

/** What the banner shows. A new object on every change, so it works as a React snapshot. */
export type UpdateBannerState = {
  /** The latest staged update of this launch, or null. */
  staged: StagedUpdate | null;
  /** The person closed the banner for `staged`. A newer staged update shows it again. */
  dismissed: boolean;
};

/** The plugin's API, at `hotUpdater.updateBanner` on the instance `HotUpdater.init` returns. */
export type UpdateBannerApi = {
  getSnapshot(): UpdateBannerState;
  /** True while an update waits for a restart and the banner was not closed. */
  isReady(): boolean;
  /** Hides the banner until another update is staged; the staged one still starts next launch. */
  dismiss(): void;
  /** Calls `listener` after every change; returns the unsubscribe function. */
  subscribe(listener: () => void): () => void;
};

export type UpdateBannerOptions = {
  /**
   * Also show the banner in debug builds (`__DEV__`). Off by default: a debug build loads its
   * bundle from Metro, so a staged update there is a test of the banner, not a real update.
   */
  debug?: boolean;
};

export const UPDATE_BANNER_PLUGIN_ID = "updateBanner";

const EMPTY: UpdateBannerState = { staged: null, dismissed: false };

/** The state machine the plugin and the tests share; no React Native, no SDK. */
export function createUpdateBannerStore(now: () => number = Date.now) {
  let state = EMPTY;
  const listeners = new Set<() => void>();

  function set(next: UpdateBannerState) {
    state = next;
    for (const listener of [...listeners]) {
      try {
        listener();
      } catch (error) {
        console.warn("[hot-updater-update-banner] a listener threw", error);
      }
    }
  }

  const api: UpdateBannerApi = {
    getSnapshot: () => state,
    isReady: () => state.staged !== null && !state.dismissed,
    dismiss() {
      if (state.staged && !state.dismissed) set({ ...state, dismissed: true });
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };

  return {
    api,
    staged(info: BundleDownloadedInfo) {
      const current = state.staged;
      // The same artifact reported again (a retried check) keeps a closed banner closed.
      if (current && current.bundleId === info.toBundleId && current.releaseId === info.toReleaseId) return;
      set({
        staged: {
          releaseId: info.toReleaseId,
          bundleId: info.toBundleId,
          channel: info.channel,
          delivery: info.delivery,
          stagedAt: now(),
        },
        dismissed: false,
      });
    },
  };
}

/**
 * The Hot Updater client plugin behind `<UpdateBanner />`. It listens for `onBundleDownloaded`
 * and keeps whether an update waits for a restart. Pass it to `plugins` in `HotUpdater.init`:
 *
 * ```ts
 * const hotUpdater = HotUpdater.init({ baseURL, plugins: [insights(), updateBanner()] });
 * hotUpdater.updateBanner.isReady();
 * ```
 */
export function updateBanner(options: UpdateBannerOptions = {}) {
  return definePlugin({
    id: UPDATE_BANNER_PLUGIN_ID,
    setup(context: HotUpdaterClientContext) {
      const store = createUpdateBannerStore(() => context.now());
      const quiet = context.isDebugBuild && !options.debug;
      return {
        hooks: {
          onBundleDownloaded(info: BundleDownloadedInfo) {
            if (!quiet) store.staged(info);
          },
        },
        api: store.api,
      };
    },
  });
}

/**
 * `defineClientPlugin` of `@hot-updater/protocol` is this identity function; a local copy keeps
 * the package free of runtime imports, so it loads in Expo Go and in plain Node tests.
 */
function definePlugin<const P extends HotUpdaterClientPlugin>(plugin: P): P {
  return plugin;
}
