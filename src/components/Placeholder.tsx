/*
 * Author: Douglas Dickens
 * Date: 2026-12-08
 *
 * A temporary screen that stands in for a real one until it is built
 * It takes a title and an optional note so it isn't treated as a route/finished screen
 * shows the taken title and note centred, using the colours and text styles from theme.ts.
 *
 * Every route uses it at first, so the whole app can be clicked through and tested
 * before any real screen exists. Teammates replace it with their own screen.
 */

import { useTheme } from "@/constants/theme";
import { Text, View } from "react-native";

type Props = {
  title: string;
  /** extra line under the title, e.g. "Screen 1.6, owned by Caelan" */
  note?: string;
};

// Component
export default function PlaceholderScreen({ title, note }: Props) {
  // Theme tokens (switches with light and dark mode)
  const { colors, spacing, typography } = useTheme();

  return (
    <View
      style={{
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        padding: spacing.xl,
        backgroundColor: colors.background,
      }}
    >
      <Text style={[typography.title, { color: colors.text }]}>{title}</Text>
      {note ? (
        <Text style={[typography.label, { color: colors.textMuted, marginTop: spacing.sm, textAlign: "center" }]}>
          {note}
        </Text>
      ) : null}
    </View>
  );
}