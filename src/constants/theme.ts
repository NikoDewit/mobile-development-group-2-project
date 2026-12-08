/*
 * Author: Douglas Dickens
 * Date: 2026-12-08
 *
 * PotLuck's design from the Figma: light and dark colours,
 * Inter text styles, spacing, corner radius and sizes. Screens and shared components
 * import from here instead of typing hex codes or numbers, so the whole app   changes in one place.
 *
 * useTheme() returns the colour set for the phone's light or dark mode, plus the other tokens.
 * Example: const { colors, spacing, typography } = useTheme();
 */

import { useColorScheme } from "react-native";

// Colours
// Names match the token table in the Figma Rebuild Spec and Caelan's colors.ts.
export const lightColors = {
  primary: "#3B6FD4", // main buttons, active tab, links, FAB
  primaryPressed: "#2F59AD", // pressed state; text on primaryTint
  primaryTint: "#E8EFFC", // selected chips, highlighted rows, info banners
  onPrimary: "#FFFFFF", // text and icons on primary buttons
  secondary: "#F26B5B", // accents only (logo dot, illustrations)

  background: "#F7F9FC", // screen background
  surface: "#FFFFFF", // cards, sheets, inputs
  surfaceAlt: "#EEF2F9", // input fields, segmented controls, skeletons, empty bar tracks
  border: "#DDE3EE", // dividers, card outlines

  text: "#1A2233", // primary text
  textMuted: "#5B6478", // captions, labels, placeholders

  success: "#2F9E6E", // owed to you, settled, within budget
  successTint: "#E3F5EC",
  successText: "#237A55", // success text under 24 px
  danger: "#D64545", // you owe, over budget, errors
  dangerTint: "#FBE9E9",
  warning: "#E8A317", // approaching budget, pending
  warningTint: "#FCF3DC",
  warningText: "#8A5A00", // warning text under 24 px
};

export type ThemeColors = typeof lightColors;

export const darkColors: ThemeColors = {
  primary: "#6C93E8",
  primaryPressed: "#86A6EE",
  primaryTint: "#1E2A47",
  onPrimary: "#0F1420",
  secondary: "#F58375",

  background: "#0F1420",
  surface: "#1A2133",
  surfaceAlt: "#232C42",
  border: "#2E3850",

  text: "#E6EAF2",
  textMuted: "#9AA4BA",

  success: "#4FC38A",
  successTint: "#15291F",
  successText: "#4FC38A", // no dark value in the spec; the dark success colour is already readable
  danger: "#F07070",
  dangerTint: "#2D1A1C",
  warning: "#F2BC4B",
  warningTint: "#2E2614", // TODO: Figma shows this as #2D25..., copy the full hex from Figma
  warningText: "#F2BC4B", // no dark value in the spec; the dark warning colour is already readable
};

// Avatar colours
// White initials on a darkened member colour (4.5:1 contrast). Same in light and dark mode.
// Give each group member the next colour in the list, by their order in the group.
export const avatarColors = ["#3B6FD4", "#A9502F", "#6B4FC8", "#17808A", "#A0670C", "#B83E80"];

// Fonts
// Inter isn't loaded yet. Until it is, React Native falls back to the system font.
// These names are the ones the @expo-google-fonts/inter package uses.
export const fonts = {
  regular: "Inter_400Regular",
  medium: "Inter_500Medium",
  semiBold: "Inter_600SemiBold",
  bold: "Inter_700Bold",
};

// Text styles (size/weight from the design standards)
export const typography = {
  amount: { fontFamily: fonts.bold, fontSize: 34, fontVariant: ["tabular-nums"] as const },
  display: { fontFamily: fonts.bold, fontSize: 28 },
  title: { fontFamily: fonts.bold, fontSize: 22 },
  heading: { fontFamily: fonts.semiBold, fontSize: 17 },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22 },
  label: { fontFamily: fonts.medium, fontSize: 13 },
  caption: { fontFamily: fonts.regular, fontSize: 12 }, // use with colors.textMuted
};

// Spacing (4, 8, 12, 16, 24, 32)
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  screen: 20, // padding around each screen
  card: 16, // padding inside cards
};

// Corner radius
export const radius = {
  button: 12,
  input: 12,
  card: 16,
  chip: 999, // fully rounded
};

// Sizes
export const sizes = {
  buttonHeight: 52,
  inputHeight: 52,
  minTouchTarget: 44, // every tappable thing is at least this tall and wide
  icon: 24, // outline icons; filled only for the active tab
  tabBarHeight: 84, // including the bottom safe area
};

// Hook
// Picks light or dark colours from the phone's setting. When the profile screen's
// appearance option (system / light / dark) is built, it can override this here.
export function useTheme() {
  const scheme = useColorScheme();
  const colors = scheme === "dark" ? darkColors : lightColors;

  return { colors, typography, spacing, radius, sizes, avatarColors, isDark: scheme === "dark" };
}
