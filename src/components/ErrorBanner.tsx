// reusable red banner with an alert icon, shown at the top of a form when something goes wrong
// TODO: switch colours, font and spacing to doug's theme.ts once it's pushed

import { colors } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";

type ErrorBannerProps = {
  message: string;
};

export function ErrorBanner({ message }: ErrorBannerProps) {
  return (
    <View style={styles.banner}>
      <Ionicons name="alert-circle-outline" size={18} color={colors.danger} />
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    backgroundColor: colors.dangerTint,
    borderRadius: 12,
    padding: 12,
    marginBottom: 20,
  },
  text: {
    flex: 1,
    fontSize: 13,
    color: colors.danger,
  },
});
