// A react-native stand-in for the component tests: host components render as named elements.
import { createElement } from "react";
const host = (name) => ({ children, style, ...props }) => createElement(name, { ...props, style: typeof style === "function" ? style({ pressed: false }) : style }, typeof children === "function" ? children({ pressed: false }) : children);
export const View = host("View");
export const Text = host("Text");
export const Pressable = host("Pressable");
class AnimatedValue {
    value;
    constructor(value) {
        this.value = value;
    }
    setValue(value) {
        this.value = value;
    }
    interpolate() {
        return 0;
    }
}
export const Animated = {
    View: host("Animated.View"),
    Value: AnimatedValue,
    timing: (value, config) => ({
        start: () => value.setValue(config.toValue),
    }),
};
export const AccessibilityInfo = {
    announced: [],
    announceForAccessibility(message) {
        AccessibilityInfo.announced.push(message);
    },
    isReduceMotionEnabled: () => Promise.resolve(false),
};
export const stub = { colorScheme: "light", fontScale: 1 };
export const useColorScheme = () => stub.colorScheme;
export const useWindowDimensions = () => ({ width: 390, height: 844, scale: 3, fontScale: stub.fontScale });
//# sourceMappingURL=react-native-stub.js.map