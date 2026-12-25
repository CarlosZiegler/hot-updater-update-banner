/** Colors and shape of the banner. Every field is optional on the component's `theme` prop. */
export type UpdateBannerTheme = {
  background: string;
  border: string;
  title: string;
  message: string;
  iconBackground: string;
  icon: string;
  actionBackground: string;
  actionText: string;
  dismiss: string;
  shadow: string;
  /** Corner radius of the card. */
  radius: number;
  /** Corner radius of the restart button; a large value makes a pill. */
  actionRadius: number;
};

export const defaultThemes: Record<"light" | "dark", UpdateBannerTheme> = {
  light: {
    background: "#FFFFFF",
    border: "rgba(15, 23, 42, 0.08)",
    title: "#0F172A",
    message: "#475569",
    iconBackground: "rgba(15, 23, 42, 0.06)",
    icon: "#0F172A",
    actionBackground: "#0F172A",
    actionText: "#FFFFFF",
    dismiss: "#64748B",
    shadow: "#0F172A",
    radius: 16,
    actionRadius: 999,
  },
  dark: {
    background: "#1E293B",
    border: "rgba(255, 255, 255, 0.10)",
    title: "#F8FAFC",
    message: "#CBD5E1",
    iconBackground: "rgba(255, 255, 255, 0.08)",
    icon: "#F8FAFC",
    actionBackground: "#F8FAFC",
    actionText: "#0F172A",
    dismiss: "#94A3B8",
    shadow: "#000000",
    radius: 16,
    actionRadius: 999,
  },
};

export function resolveTheme(
  scheme: "light" | "dark" | null | undefined,
  overrides: Partial<UpdateBannerTheme> | undefined,
): UpdateBannerTheme {
  return { ...defaultThemes[scheme === "dark" ? "dark" : "light"], ...overrides };
}
