/*
 * File: Banner.tsx
 * Author: Niko
 *
 * A rounded message box with an icon, used for the split check ("Adds up to $138.00"),
 * form errors and the budget warning on the expense screens.
 * Props: tone ("success", "danger" or "warning") picks the colours, message is the text.
 * Colours come from useTheme(), so it follows light and dark mode.
 */

import { useTheme } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";

// Types
export type BannerTone = "success" | "danger" | "warning";

type BannerProps = {
  tone: BannerTone;
  message: string;
};

// Component
export function Banner({ tone, message }: BannerProps) {
  const { colors, typography, spacing, radius } = useTheme();

  // Background, text colour and icon for each tone
  const palette = {
    success: {
      background: colors.successTint,
      text: colors.successText,
      icon: "checkmark-circle-outline",
    },
    danger: {
      background: colors.dangerTint,
      text: colors.danger,
      icon: "alert-circle-outline",
    },
    warning: {
      background: colors.warningTint,
      text: colors.warningText,
      icon: "warning-outline",
    },
  } as const;
  const { background, text, icon } = palette[tone];

  return (
    <View
      accessibilityRole={tone === "danger" ? "alert" : undefined}
      accessibilityLiveRegion="polite"
      style={[
        styles.banner,
        {
          backgroundColor: background,
          borderRadius: radius.input,
          padding: spacing.md,
          gap: spacing.sm,
        },
      ]}
    >
      <Ionicons name={icon} size={18} color={text} />
      <Text style={[typography.label, styles.message, { color: text }]}>
        {message}
      </Text>
    </View>
  );
}

// Static styles
const styles = StyleSheet.create({
  banner: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  message: {
    flex: 1,
  },
});
