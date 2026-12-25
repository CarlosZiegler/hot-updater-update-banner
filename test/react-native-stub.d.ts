import { type ReactNode } from "react";
export declare const View: ({ children, style, ...props }: {
    children?: ReactNode | ((state: {
        pressed: boolean;
    }) => ReactNode);
    style?: unknown;
}) => import("react").ReactElement<{
    style: any;
}, string | import("react").JSXElementConstructor<any>>;
export declare const Text: ({ children, style, ...props }: {
    children?: ReactNode | ((state: {
        pressed: boolean;
    }) => ReactNode);
    style?: unknown;
}) => import("react").ReactElement<{
    style: any;
}, string | import("react").JSXElementConstructor<any>>;
export declare const Pressable: ({ children, style, ...props }: {
    children?: ReactNode | ((state: {
        pressed: boolean;
    }) => ReactNode);
    style?: unknown;
}) => import("react").ReactElement<{
    style: any;
}, string | import("react").JSXElementConstructor<any>>;
declare class AnimatedValue {
    value: number;
    constructor(value: number);
    setValue(value: number): void;
    interpolate(): number;
}
export declare const Animated: {
    View: ({ children, style, ...props }: {
        children?: ReactNode | ((state: {
            pressed: boolean;
        }) => ReactNode);
        style?: unknown;
    }) => import("react").ReactElement<{
        style: any;
    }, string | import("react").JSXElementConstructor<any>>;
    Value: typeof AnimatedValue;
    timing: (value: AnimatedValue, config: {
        toValue: number;
    }) => {
        start: () => void;
    };
};
export declare const AccessibilityInfo: {
    announced: string[];
    announceForAccessibility(message: string): void;
    isReduceMotionEnabled: () => Promise<boolean>;
};
export declare const stub: {
    colorScheme: "light" | "dark" | null;
    fontScale: number;
};
export declare const useColorScheme: () => "light" | "dark" | null;
export declare const useWindowDimensions: () => {
    width: number;
    height: number;
    scale: number;
    fontScale: number;
};
export {};
//# sourceMappingURL=react-native-stub.d.ts.map