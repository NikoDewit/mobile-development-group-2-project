// reusable red banner with an alert icon, shown at the top of a form when something goes wrong

import {
    radius,
    spacing,
    typography,
    useTheme,
    type ThemeColors,
} from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";

type ErrorBannerProps = {
  message: string;
};

export function ErrorBanner({ message }: ErrorBannerProps) {
  const { colors } = useTheme();
  // rebuild the styles only when the colours change (light/dark switch)
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={styles.banner}>
      <Ionicons name="alert-circle-outline" size={18} color={colors.danger} />
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

// styles live in a function so they can use the current light or dark colours
function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    banner: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: spacing.sm,
      backgroundColor: colors.dangerTint,
      borderRadius: radius.input,
      padding: spacing.md,
      marginBottom: spacing.xl,
    },
    text: {
      ...typography.label,
      flex: 1,
      color: colors.danger,
    },
  });
}
