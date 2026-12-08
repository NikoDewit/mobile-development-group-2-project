// reusable blue button used for the main action on a screen (log in, create account, etc.)
// shows a spinner and can't be pressed again while something is loading
// TODO: switch colours, font and spacing to doug's theme.ts once it's pushed

import { colors } from "@/constants/colors";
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
  return (
    <Pressable
      onPress={onPress}
      //stops double taps while waiting on supabase
      disabled={isLoading}
      //pressed is true while the user's finger is on the button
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

const styles = StyleSheet.create({
  button: {
    height: 48,
    backgroundColor: colors.primary,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonPressed: {
    backgroundColor: colors.primaryPressed,
  },
  text: {
    color: colors.onPrimary,
    fontSize: 16,
    fontWeight: "600",
  },
});
