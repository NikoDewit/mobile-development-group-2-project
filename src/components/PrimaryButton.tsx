// reusable blue button used for the main action on a screen (log in, create account, etc.)
// shows a spinner while loading, and can be turned off until a form is ready

import {
    radius,
    sizes,
    typography,
    useTheme,
    type ThemeColors,
} from "@/constants/theme";
import { useMemo } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text } from "react-native";

type PrimaryButtonProps = {
  title: string;
  onPress: () => void;
  isLoading?: boolean;
  disabled?: boolean;
};

export function PrimaryButton({
  title,
  onPress,
  isLoading = false,
  disabled = false,
}: PrimaryButtonProps) {
  const { colors } = useTheme();
  // rebuild the styles only when the colours change (light/dark switch)
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <Pressable
      onPress={onPress}
      // can't press it while loading (stops double taps) or while it's turned off
      disabled={isLoading || disabled}
      // pressed is true while the user's finger is on the button
      style={({ pressed }) => [
        styles.button,
        pressed && styles.buttonPressed,
        disabled && styles.buttonDisabled,
      ]}
    >
      {isLoading ? (
        <ActivityIndicator color={colors.onPrimary} />
      ) : (
        <Text style={styles.text}>{title}</Text>
      )}
    </Pressable>
  );
}

// styles live in a function so they can use the current light or dark colours
function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    button: {
      height: sizes.buttonHeight,
      backgroundColor: colors.primary,
      borderRadius: radius.button,
      alignItems: "center",
      justifyContent: "center",
    },
    buttonPressed: {
      backgroundColor: colors.primaryPressed,
    },
    // faded so it's clear you can't tap it yet
    buttonDisabled: {
      opacity: 0.5,
    },
    text: {
      ...typography.heading,
      color: colors.onPrimary,
    },
  });
}
