// A react-native stand-in for the component tests: host components render as named elements.
import { createElement, type ReactNode } from "react";

const host =
  (name: string) =>
  ({ children, style, ...props }: { children?: ReactNode | ((state: { pressed: boolean }) => ReactNode); style?: unknown }) =>
    createElement(
      name,
      { ...props, style: typeof style === "function" ? style({ pressed: false }) : style },
      typeof children === "function" ? children({ pressed: false }) : children,
    );

export const View = host("View");
export const Text = host("Text");
export const Pressable = host("Pressable");

class AnimatedValue {
  constructor(public value: number) {}
  setValue(value: number) {
    this.value = value;
  }
  interpolate() {
    return 0;
  }
}

export const Animated = {
  View: host("Animated.View"),
  Value: AnimatedValue,
  timing: (value: AnimatedValue, config: { toValue: number }) => ({
    start: () => value.setValue(config.toValue),
  }),
};

export const AccessibilityInfo = {
  announced: [] as string[],
  announceForAccessibility(message: string) {
    AccessibilityInfo.announced.push(message);
  },
  isReduceMotionEnabled: () => Promise.resolve(false),
};

export const stub = { colorScheme: "light" as "light" | "dark" | null, fontScale: 1 };
export const useColorScheme = () => stub.colorScheme;
export const useWindowDimensions = () => ({ width: 390, height: 844, scale: 3, fontScale: stub.fontScale });
