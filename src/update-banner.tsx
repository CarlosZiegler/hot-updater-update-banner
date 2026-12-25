import { useEffect, useRef, type ReactNode } from "react";
import {
  AccessibilityInfo,
  Animated,
  Pressable,
  Text,
  useColorScheme,
  useWindowDimensions,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { resolveTheme, type UpdateBannerTheme } from "./theme.js";
import { updateBannerTranslations, type UpdateBannerTranslations } from "./translations.js";
import { useUpdateBanner, type UpdateBannerHost } from "./use-update-banner.js";

export type UpdateBannerProps = {
  /** The HotUpdater instance with `updateBanner()` in its plugins; null renders nothing. */
  hotUpdater: UpdateBannerHost | null | undefined;
  /** Copy; English by default. Fields you leave out fall back to English. */
  translations?: Partial<UpdateBannerTranslations>;
  /** Colors and radii over the light or dark default. */
  theme?: Partial<UpdateBannerTheme>;
  /** Forces a scheme; by default the system's (`useColorScheme`). */
  colorScheme?: "light" | "dark";
  /** Which edge the banner floats at. */
  position?: "top" | "bottom";
  /** Distance from that edge, on top of `insets`: a tab bar's height, for example. */
  offset?: number;
  /** Safe-area insets, e.g. `useSafeAreaInsets()` from react-native-safe-area-context. */
  insets?: Partial<Record<"top" | "bottom" | "left" | "right", number>>;
  /** Replaces the arrow icon; null hides it. */
  icon?: ReactNode | null;
  /** Called before the restart, e.g. for analytics. */
  onRestart?: () => void;
  onDismiss?: () => void;
  /** Extra style for the card. */
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/**
 * "Update ready · Restart to apply changes": a compact card floated over the app once Hot
 * Updater staged a bundle. Restart reloads into it; closing hides it until another update is
 * staged (the staged one starts at the next launch anyway). Renders nothing otherwise.
 */
export function UpdateBanner(props: UpdateBannerProps) {
  const banner = useUpdateBanner(props.hotUpdater);
  if (!banner.visible) return null;
  return <VisibleBanner {...props} banner={banner} />;
}

function VisibleBanner({
  banner,
  translations,
  theme: themeOverrides,
  colorScheme,
  position = "bottom",
  offset = 16,
  insets,
  icon,
  onRestart,
  onDismiss,
  style,
  testID = "update-banner",
}: UpdateBannerProps & { banner: ReturnType<typeof useUpdateBanner> }) {
  const systemScheme = useColorScheme();
  const theme = resolveTheme(colorScheme ?? systemScheme, themeOverrides);
  const copy = { ...updateBannerTranslations.en, ...translations };
  // Large text: the button moves under the copy instead of squeezing it.
  const stacked = useWindowDimensions().fontScale > 1.3;
  const appear = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let cancelled = false;
    AccessibilityInfo.announceForAccessibility?.(`${copy.title}. ${copy.message}`);
    void AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduce) => {
        if (cancelled) return;
        if (reduce) appear.setValue(1);
        else Animated.timing(appear, { toValue: 1, duration: 220, useNativeDriver: true }).start();
      });
    return () => {
      cancelled = true;
    };
    // Once per staged update: the copy can change while it shows without a new announcement.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [banner.staged?.bundleId]);

  const edge = (insets?.[position] ?? 0) + offset;
  const shift = appear.interpolate({ inputRange: [0, 1], outputRange: [position === "bottom" ? 16 : -16, 0] });

  const action = (
    <Pressable
      accessibilityRole="button"
      testID={`${testID}-restart`}
      onPress={() => {
        onRestart?.();
        void banner.restart();
      }}
      style={({ pressed }) => ({
        minHeight: 44,
        minWidth: 44,
        flexBasis: stacked ? "100%" : undefined,
        paddingHorizontal: 18,
        borderRadius: theme.actionRadius,
        backgroundColor: theme.actionBackground,
        alignItems: "center",
        justifyContent: "center",
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <Text style={{ color: theme.actionText, fontSize: 15, fontWeight: "600" }}>{copy.restart}</Text>
    </Pressable>
  );

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: "absolute",
        left: (insets?.left ?? 0) + 16,
        right: (insets?.right ?? 0) + 16,
        [position]: edge,
      }}
    >
      <Animated.View
        testID={testID}
        accessibilityLiveRegion="polite"
        style={[
          {
            flexDirection: "row",
            flexWrap: stacked ? "wrap" : "nowrap",
            alignItems: "center",
            gap: 12,
            padding: 12,
            borderRadius: theme.radius,
            borderWidth: 1,
            borderColor: theme.border,
            backgroundColor: theme.background,
            shadowColor: theme.shadow,
            shadowOpacity: 0.16,
            shadowRadius: 16,
            shadowOffset: { width: 0, height: 6 },
            elevation: 6,
            opacity: appear,
            transform: [{ translateY: shift }],
          },
          style,
        ]}
      >
        {icon === null ? null : (
          <View
            importantForAccessibility="no-hide-descendants"
            accessibilityElementsHidden
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              backgroundColor: theme.iconBackground,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {icon ?? <Text style={{ color: theme.icon, fontSize: 20, fontWeight: "700" }}>↑</Text>}
          </View>
        )}

        <View style={{ flex: 1, minWidth: stacked ? "60%" : undefined }}>
          <Text accessibilityRole="header" style={{ color: theme.title, fontSize: 16, fontWeight: "600" }}>
            {copy.title}
          </Text>
          <Text style={{ color: theme.message, fontSize: 14 }}>{copy.message}</Text>
        </View>

        {stacked ? null : action}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={copy.dismiss}
          testID={`${testID}-dismiss`}
          hitSlop={4}
          onPress={() => {
            onDismiss?.();
            banner.dismiss();
          }}
          style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}
        >
          <Text style={{ color: theme.dismiss, fontSize: 18 }}>✕</Text>
        </Pressable>
        {stacked ? action : null}
      </Animated.View>
    </View>
  );
}
