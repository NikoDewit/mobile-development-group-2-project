/*
 * File: SpendingChart.tsx
 * Author: Niko
 *
 * A horizontal bar chart of spending by category, drawn with plain views (no chart library).
 * Props: data, the list from spendingByCategory (largest first).
 * Each row shows the category name, its amount and percent, and a bar whose length is that
 * category's share of the biggest one. The numbers are written next to every bar, so colour is
 * never the only way to read it, and each row has a screen reader label.
 * Colours, text styles and shared components come from theme.ts and components/.
 */

import { Card } from "@/components/Card";
import { useTheme } from "@/constants/theme";
import type { CategoryTotal } from "@/lib/expenses/spendingByCategory";
import { formatCents } from "@/lib/expenses/split";
import { StyleSheet, Text, View } from "react-native";

// Types
type Props = {
  data: CategoryTotal[];
};

// Component
export function SpendingChart({ data }: Props) {
  const { colors, typography, spacing } = useTheme();
  // data is sorted largest first, so the first bar is the full width
  const largest = data[0]?.cents ?? 0;

  return (
    <Card style={{ gap: spacing.md }}>
      <Text style={[typography.heading, { color: colors.text }]}>
        Spending by category
      </Text>

      {data.map((item) => {
        // A very small category still gets a visible sliver
        const barPercent =
          largest > 0
            ? Math.max(3, Math.round((item.cents * 100) / largest))
            : 0;
        return (
          <View
            key={item.category}
            accessible
            accessibilityLabel={`${item.category}: ${formatCents(item.cents)}, ${item.percent} percent of spending`}
            style={{ gap: 6 }}
          >
            <View style={styles.labelRow}>
              <Text style={[typography.body, { color: colors.text }]}>
                {item.category}
              </Text>
              <Text
                style={[
                  typography.caption,
                  styles.tabular,
                  { color: colors.textMuted },
                ]}
              >
                {formatCents(item.cents)} · {item.percent}%
              </Text>
            </View>
            <View style={[styles.track, { backgroundColor: colors.border }]}>
              <View
                style={[
                  styles.bar,
                  { width: `${barPercent}%`, backgroundColor: colors.primary },
                ]}
              />
            </View>
          </View>
        );
      })}
    </Card>
  );
}

// Static styles
const styles = StyleSheet.create({
  labelRow: { flexDirection: "row", justifyContent: "space-between" },
  tabular: { fontVariant: ["tabular-nums"] },
  track: { height: 8, borderRadius: 4, overflow: "hidden" },
  bar: { height: 8, borderRadius: 4 },
});
