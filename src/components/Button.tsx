/*
 * File: Button.tsx
 * Author: Douglas Dickens
 * Date: 2026-12-08
 *
 * The shared button component for every screen in PotLuck, in four styles: primary, secondary, ghost and danger.
 * Props: title (the text), onPress (what happens on tap), variant (which style, primary by default),
 * isLoading (shows a spinner and blocks taps), disabled (fades it and blocks taps) and style (extra layout).
 * It looks up the colours for the chosen variant from useTheme(), so it follows light and dark mode,
 * and changes its look while a finger is on it.
 * It renders a 52 px tall rounded Pressable with either the title or a spinner inside.
 */

import { useTheme, type ThemeColors } from "@/constants/theme";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  type StyleProp,
  type ViewStyle,
} from "react-native";

// Types
export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

type ButtonProps = {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  isLoading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>; // e.g. { marginTop: 16 } from the screen
};

// Variant colours
// Background and text colour for each style. Ghost has no background, just blue text.
function getVariantColors(variant: ButtonVariant, colors: ThemeColors) {
  switch (variant) {
    case "secondary":
      return { background: colors.primaryTint, text: colors.primaryPressed };
    case "ghost":
      return { background: "transparent", text: colors.primary };
    case "danger":
      return { background: colors.danger, text: colors.onPrimary };
    default:
      return { background: colors.primary, text: colors.onPrimary };
  }
}

// Component
export function Button({
  title,
  onPress,
  variant = "primary",
  isLoading = false,
  disabled = false,
  style,
}: ButtonProps) {
  const { colors, typography, spacing, radius, sizes } = useTheme();
  const variantColors = getVariantColors(variant, colors);
  const isBlocked = disabled || isLoading;

  return (
    <Pressable
      onPress={onPress}
      disabled={isBlocked} // no double taps while saving
      accessibilityRole="button"
      accessibilityState={{ disabled: isBlocked, busy: isLoading }}
      style={({ pressed }) => [
        styles.button,
        {
          height: sizes.buttonHeight,
          borderRadius: radius.button,
          paddingHorizontal: spacing.xl,
          backgroundColor: variantColors.background,
        },
        // primary has its own pressed colour in the theme; the others fade slightly
        pressed && (variant === "primary" ? { backgroundColor: colors.primaryPressed } : styles.pressedFade),
        disabled && styles.disabled,
        style,
      ]}
    >
      {isLoading ? (
        <ActivityIndicator color={variantColors.text} />
      ) : (
        <Text style={[typography.heading, { color: variantColors.text }]}>{title}</Text>
      )}
    </Pressable>
  );
}

// Static styles
const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
  },
  pressedFade: {
    opacity: 0.8,
  },
  disabled: {
    opacity: 0.5,
  },
});