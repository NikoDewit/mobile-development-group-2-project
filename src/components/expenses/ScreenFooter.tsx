/*
 * File: ScreenFooter.tsx
 * Author: Niko
 *
 * The bottom area that holds a screen's main button (Save expense, Done).
 * Props: children (usually one Button).
 * It adds the phone's bottom safe-area space, so the button is never hidden behind
 * the Android navigation bar, and uses the screen padding and background from theme.ts.
 */

import { useTheme } from "@/constants/theme";
import type { ReactNode } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// Component
export function ScreenFooter({ children }: { children: ReactNode }) {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={{
        padding: spacing.screen,
        paddingBottom: spacing.screen + insets.bottom,
        backgroundColor: colors.background,
      }}
    >
      {children}
    </View>
  );
}
