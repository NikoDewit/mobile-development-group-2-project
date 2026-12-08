/*
 * File: Avatar.tsx
 * Author: Douglas Dickens
 * Date: 2026-12-08
 *
 * A round avatar that shows a group member's initials on their member colour.
 * Props: name (the member's display name), colorIndex (their order in the group, 0 for the first member)
 * and size (diameter in px, 40 by default).
 * It turns the name into one or two initials and picks a colour from avatarColors in the theme,
 * wrapping around when a group has more members than colours.
 * It renders a circular View with white initials, sized so the text scales with the circle.
 */

import { fonts, useTheme } from "@/constants/theme";
import { StyleSheet, Text, View } from "react-native";

// Types
type AvatarProps = {
  name: string;
  colorIndex?: number;
  size?: number;
};

// Initials
// "Douglas Dickens" -> "DD", "Caelan" -> "C", "  " -> "?"
export function getInitials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";

  const first = words[0][0];
  const last = words.length > 1 ? words[words.length - 1][0] : "";
  return (first + last).toUpperCase();
}

// Component
export function Avatar({ name, colorIndex = 0, size = 40 }: AvatarProps) {
  const { avatarColors } = useTheme();
  // % wraps the 7th member back to the 1st colour; Math.abs guards against -1
  const backgroundColor = avatarColors[Math.abs(colorIndex) % avatarColors.length];

  return (
    <View
      accessibilityRole="image"
      accessibilityLabel={name}
      style={[styles.circle, { width: size, height: size, borderRadius: size / 2, backgroundColor }]}
    >
      <Text style={[styles.initials, { fontSize: size * 0.4 }]}>{getInitials(name)}</Text>
    </View>
  );
}

// Static styles
const styles = StyleSheet.create({
  circle: {
    alignItems: "center",
    justifyContent: "center",
  },
  initials: {
    color: "#FFFFFF", // white on every avatar colour, same in light and dark (see theme.ts)
    fontFamily: fonts.semiBold,
  },
});