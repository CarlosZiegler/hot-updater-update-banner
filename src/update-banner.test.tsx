import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AccessibilityInfo, stub } from "../test/react-native-stub";
import { createUpdateBannerStore } from "./plugin.js";
import { updateBannerTranslations } from "./translations.js";
import { UpdateBanner } from "./update-banner.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const staged = {
  channel: "production",
  fromBundleId: "a",
  fromReleaseId: null,
  toBundleId: "b",
  toReleaseId: "r1",
  updateStrategy: "fingerprint" as const,
  delivery: "patch" as const,
  patchFallback: false,
};

function host() {
  const store = createUpdateBannerStore(() => 1);
  const reload = vi.fn(async () => {});
  return { store, hotUpdater: { updateBanner: store.api, reload } };
}

let renderer: ReactTestRenderer | undefined;
const render = async (element: React.ReactElement) => {
  await act(async () => {
    renderer = create(element);
  });
  return renderer!;
};
const texts = (r: ReactTestRenderer) => r.root.findAll((n) => (n.type as unknown) === "Text").map((n) => n.props.children);

afterEach(() => {
  act(() => renderer?.unmount());
  renderer = undefined;
  stub.colorScheme = "light";
  stub.fontScale = 1;
  AccessibilityInfo.announced.length = 0;
});

describe("UpdateBanner", () => {
  it("renders nothing without an instance or before an update is staged", async () => {
    expect((await render(<UpdateBanner hotUpdater={null} />)).toJSON()).toBeNull();
    act(() => renderer?.unmount());
    expect((await render(<UpdateBanner hotUpdater={host().hotUpdater} />)).toJSON()).toBeNull();
  });

  it("appears once a bundle is staged, announces itself and restarts into it", async () => {
    const { store, hotUpdater } = host();
    const onRestart = vi.fn();
    const r = await render(<UpdateBanner hotUpdater={hotUpdater} onRestart={onRestart} />);
    await act(async () => store.staged(staged));
    expect(texts(r)).toEqual(["↑", "Update ready", "Restart to apply changes", "Restart", "✕"]);
    expect(AccessibilityInfo.announced).toEqual(["Update ready. Restart to apply changes"]);

    await act(async () => r.root.findByProps({ testID: "update-banner-restart" }).props.onPress());
    expect(onRestart).toHaveBeenCalledOnce();
    expect(hotUpdater.reload).toHaveBeenCalledOnce();
  });

  it("hides on dismiss and comes back for a newer update", async () => {
    const { store, hotUpdater } = host();
    const onDismiss = vi.fn();
    const r = await render(<UpdateBanner hotUpdater={hotUpdater} onDismiss={onDismiss} />);
    await act(async () => store.staged(staged));
    await act(async () => r.root.findByProps({ testID: "update-banner-dismiss" }).props.onPress());
    expect(onDismiss).toHaveBeenCalledOnce();
    expect(r.toJSON()).toBeNull();
    await act(async () => store.staged({ ...staged, toBundleId: "c", toReleaseId: "r2" }));
    expect(r.toJSON()).not.toBeNull();
  });

  it("uses the given copy, theme, edge and icon", async () => {
    const { store, hotUpdater } = host();
    store.staged(staged);
    stub.colorScheme = "dark";
    const r = await render(
      <UpdateBanner
        hotUpdater={hotUpdater}
        translations={updateBannerTranslations["pt-BR"]}
        theme={{ actionBackground: "#FF0000" }}
        position="top"
        offset={8}
        insets={{ top: 47 }}
        icon={null}
      />,
    );
    expect(texts(r)).toEqual(["Atualização pronta", "Reinicie para aplicar as alterações", "Reiniciar", "✕"]);
    const dismiss = r.root.findByProps({ testID: "update-banner-dismiss" });
    expect(dismiss.props.accessibilityLabel).toBe("Dispensar");
    const restart = r.root.findByProps({ testID: "update-banner-restart" });
    expect(restart.findByType("Pressable" as never).props.style.backgroundColor).toBe("#FF0000");
    const outer = r.root.findAll((n) => (n.type as unknown) === "View")[0]!;
    expect(outer.props.style.top).toBe(55);
    const card = r.root.findByProps({ testID: "update-banner" });
    expect(card.findByType("Animated.View" as never).props.style[0].backgroundColor).toBe("#1E293B");
  });

  it("moves the button under the copy with large text", async () => {
    const { store, hotUpdater } = host();
    store.staged(staged);
    stub.fontScale = 1.6;
    const r = await render(<UpdateBanner hotUpdater={hotUpdater} />);
    expect(texts(r)).toEqual(["↑", "Update ready", "Restart to apply changes", "✕", "Restart"]);
  });

  it("logs a failed restart instead of throwing", async () => {
    const { store, hotUpdater } = host();
    hotUpdater.reload.mockRejectedValueOnce(new Error("no bundle"));
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    store.staged(staged);
    const r = await render(<UpdateBanner hotUpdater={hotUpdater} />);
    await act(async () => r.root.findByProps({ testID: "update-banner-restart" }).props.onPress());
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });
});
