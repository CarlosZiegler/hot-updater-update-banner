import type { BundleDownloadedInfo, HotUpdaterClientContext } from "@hot-updater/protocol";
import { describe, expect, it, vi } from "vitest";

import { createUpdateBannerStore, updateBanner, UPDATE_BANNER_PLUGIN_ID } from "./plugin.js";

const downloaded = (over: Partial<BundleDownloadedInfo> = {}): BundleDownloadedInfo => ({
  channel: "production",
  fromBundleId: "0199a0c3-0000-7000-8000-000000000001",
  fromReleaseId: null,
  toBundleId: "0199a0c3-0000-7000-8000-000000000002",
  toReleaseId: "0199a0c3-0000-7000-8000-0000000000aa",
  updateStrategy: "fingerprint",
  delivery: "patch",
  patchFallback: false,
  ...over,
});

function setUp(options: Parameters<typeof updateBanner>[0] = {}, isDebugBuild = false) {
  const context = { isDebugBuild, now: () => 1_000 } as unknown as HotUpdaterClientContext;
  const setup = updateBanner(options).setup(context);
  return { api: setup.api, onBundleDownloaded: setup.hooks.onBundleDownloaded };
}

describe("updateBanner plugin", () => {
  it("is registered under a fixed id, so the instance types hotUpdater.updateBanner", () => {
    expect(updateBanner().id).toBe(UPDATE_BANNER_PLUGIN_ID);
    expect(UPDATE_BANNER_PLUGIN_ID).toBe("updateBanner");
  });

  it("stays hidden until a bundle is staged", () => {
    const { api } = setUp();
    expect(api.isReady()).toBe(false);
    expect(api.getSnapshot()).toEqual({ staged: null, dismissed: false });
  });

  it("shows once the SDK staged a bundle", () => {
    const { api, onBundleDownloaded } = setUp();
    onBundleDownloaded(downloaded());
    expect(api.isReady()).toBe(true);
    expect(api.getSnapshot().staged).toEqual({
      releaseId: "0199a0c3-0000-7000-8000-0000000000aa",
      bundleId: "0199a0c3-0000-7000-8000-000000000002",
      channel: "production",
      delivery: "patch",
      stagedAt: 1_000,
    });
  });

  it("stays quiet in a debug build unless asked", () => {
    const quiet = setUp({}, true);
    quiet.onBundleDownloaded(downloaded());
    expect(quiet.api.isReady()).toBe(false);

    const loud = setUp({ debug: true }, true);
    loud.onBundleDownloaded(downloaded());
    expect(loud.api.isReady()).toBe(true);
  });
});

describe("createUpdateBannerStore", () => {
  it("hides on dismiss and tells subscribers", () => {
    const store = createUpdateBannerStore(() => 5);
    const listener = vi.fn();
    store.api.subscribe(listener);
    store.staged(downloaded());
    store.api.dismiss();
    expect(store.api.isReady()).toBe(false);
    expect(store.api.getSnapshot().dismissed).toBe(true);
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("keeps a closed banner closed when the same update is reported again", () => {
    const store = createUpdateBannerStore();
    store.staged(downloaded());
    store.api.dismiss();
    store.staged(downloaded());
    expect(store.api.isReady()).toBe(false);
  });

  it("shows again for a newer staged update", () => {
    const store = createUpdateBannerStore();
    store.staged(downloaded());
    store.api.dismiss();
    store.staged(downloaded({ toBundleId: "0199a0c3-0000-7000-8000-000000000003", toReleaseId: "r2" }));
    expect(store.api.isReady()).toBe(true);
    expect(store.api.getSnapshot().staged?.releaseId).toBe("r2");
  });

  it("returns the same snapshot until something changes", () => {
    const store = createUpdateBannerStore();
    const first = store.api.getSnapshot();
    store.api.dismiss(); // nothing staged: no change
    expect(store.api.getSnapshot()).toBe(first);
    store.staged(downloaded());
    expect(store.api.getSnapshot()).not.toBe(first);
  });

  it("stops calling an unsubscribed listener, and survives one that throws", () => {
    const store = createUpdateBannerStore();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const broken = vi.fn(() => {
      throw new Error("boom");
    });
    const gone = vi.fn();
    store.api.subscribe(broken);
    store.api.subscribe(gone)();
    store.staged(downloaded());
    expect(broken).toHaveBeenCalledOnce();
    expect(gone).not.toHaveBeenCalled();
    expect(store.api.isReady()).toBe(true);
    warn.mockRestore();
  });
});
