// reusable blue button used for the main action on a screen (log in, create account, etc.)
// shows a spinner and can't be pressed again while something is loading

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
};

export function PrimaryButton({
  title,
  onPress,
  isLoading = false,
}: PrimaryButtonProps) {
  const { colors } = useTheme();
  // rebuild the styles only when the colours change (light/dark switch)
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <Pressable
      onPress={onPress}
      // stops double taps while we're waiting on supabase
      disabled={isLoading}
      // pressed is true while the user's finger is on the button
      style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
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
    text: {
      ...typography.heading,
      color: colors.onPrimary,
    },
  });
}
