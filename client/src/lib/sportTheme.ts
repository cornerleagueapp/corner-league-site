import type { CSSProperties } from "react";
import { SPORT_VISUALS } from "./sportVisuals";

export type SportTheme = {
  accent: string;
  bright: string;
  label: string;
};
// RGB channels let Tailwind opacity utilities work with the selected sport.
// Accent text and white button labels meet 4.5:1 contrast on cream surfaces.
export const SPORT_THEMES: Readonly<Record<string, SportTheme>> =
  Object.fromEntries(
    Object.entries(SPORT_VISUALS).map(([key, visual]) => [
      key,
      { accent: visual.accent, bright: visual.bright, label: visual.label },
    ]),
  );
export function sportTheme(key: string): SportTheme {
  return Object.prototype.hasOwnProperty.call(SPORT_THEMES, key)
    ? SPORT_THEMES[key]
    : SPORT_THEMES["jet-ski"];
}
export function sportThemeStyle(key: string): CSSProperties {
  void key;
  return {
    "--cl-sport-accent": "113 54 164",
    "--cl-sport-bright": "208 166 255",
    "--cl-accent": "113 54 164",
    "--sport-nav": "17 19 24",
    "--sport-nav-ink": "247 246 249",
    "--sport-nav-muted": "190 190 202",
    "--sport-nav-accent": "208 166 255",
  } as CSSProperties;
}
