/*
 * File: Chip.tsx
 * Author: Douglas Dickens
 * Date: 2026-12-08
 *
 * A small fully rounded pill used for filters and option pickers (categories, Equal / Amounts / Percent).
 * Props: label (the text), selected (whether it is the active option) and onPress (optional tap handler).
 * It picks the tinted selected colours or the plain unselected colours from useTheme(), and widens the
 * tap area with hitSlop so the 36 px chip still meets the 44 px touch target.
 */

import { useTheme } from "@/constants/theme";
import { Pressable, StyleSheet, Text } from "react-native";

// Types
type ChipProps = {
  label: string;
  selected?: boolean;
  onPress?: () => void;
};

// Component
export function Chip({ label, selected = false, onPress }: ChipProps) {
  const { colors, typography, spacing, radius } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      hitSlop={4} // 36 px + 4 above + 4 below = 44 px touch target
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.chip,
        {
          borderRadius: radius.chip,
          paddingHorizontal: spacing.md,
          backgroundColor: selected ? colors.primaryTint : colors.surface,
          borderColor: selected ? colors.primary : colors.border,
        },
        pressed && styles.pressed,
      ]}
    >
      <Text style={[typography.label, { color: selected ? colors.primaryPressed : colors.text }]}>
        {label}
      </Text>
    </Pressable>
  );
}

// Static styles
const styles = StyleSheet.create({
  chip: {
    height: 36,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "flex-start", // only as wide as its text
  },
  pressed: {
    opacity: 0.8,
  },
});