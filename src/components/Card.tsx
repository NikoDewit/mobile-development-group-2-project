/*
 * File: Card.tsx
 * Author: Douglas Dickens
 * Date: 2026-12-08
 *
 * The rounded surface box that our cards such as expense rows and budget rows are to be built inside of.
 * Props: children (whatever goes inside the card), onPress (optional, makes the whole card tappable)
 * and style (extra layout from the screen, such as a margin).
 * It applies the theme's surface colour, border, card radius and card padding, and only wraps itself
 * in a Pressable when onPress is given, so plain cards aren't announced as buttons.
 * It renders a View, or a Pressable with a pressed fade, containing the children.
 */

import { useTheme } from "@/constants/theme";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

// Types
type CardProps = {
  children: ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
};

// Component
export function Card({ children, onPress, style }: CardProps) {
  const { colors, radius, spacing } = useTheme();

  const cardStyle = [
    styles.card,
    {
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderRadius: radius.card,
      padding: spacing.card,
    },
    style,
  ];

  // Plain card: nothing to tap
  if (!onPress) {
    return <View style={cardStyle}>{children}</View>;
  }

  // Tappable card: e.g. a group card that opens the group
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [cardStyle, pressed && styles.pressed]}
    >
      {children}
    </Pressable>
  );
}

// Static styles
const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
  },
  pressed: {
    opacity: 0.85,
  },
});