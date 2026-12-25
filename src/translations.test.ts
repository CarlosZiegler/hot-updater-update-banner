import { describe, expect, it } from "vitest";

import { resolveTheme, defaultThemes } from "./theme.js";
import { updateBannerTranslations } from "./translations.js";

describe("updateBannerTranslations", () => {
  it("has every key, non-empty, in every locale", () => {
    const keys = Object.keys(updateBannerTranslations.en).sort();
    for (const [locale, copy] of Object.entries(updateBannerTranslations)) {
      expect(Object.keys(copy).sort(), locale).toEqual(keys);
      for (const value of Object.values(copy)) expect(value.trim(), locale).not.toBe("");
    }
  });
});

describe("resolveTheme", () => {
  it("picks the scheme's default and applies overrides on top", () => {
    expect(resolveTheme("dark", undefined)).toEqual(defaultThemes.dark);
    expect(resolveTheme(null, undefined)).toEqual(defaultThemes.light);
    expect(resolveTheme("light", { actionBackground: "#FF0000", radius: 8 })).toEqual({
      ...defaultThemes.light,
      actionBackground: "#FF0000",
      radius: 8,
    });
  });
});
