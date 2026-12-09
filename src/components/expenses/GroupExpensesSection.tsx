/*
 * File: GroupExpensesSection.tsx
 * Author: Niko
 *
 * The expenses part of the group details screen (Figma 1.10).
 * Props: groupId (the group's database id) and members (id and name of each member).
 * Shows an "Expenses" heading with a "See all" link, the three newest expenses (tap one to open
 * its detail), and an "Add expense" button that opens the form for this group. It reloads whenever
 * the group screen comes back into focus, so a new expense appears straight away.
 * It also shows loading, error and "no expenses yet" states.
 * Colours, text styles and shared components come from theme.ts and components/.
 */

import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Banner } from "@/components/expenses/Banner";
import { useTheme } from "@/constants/theme";
import type { Member } from "@/lib/expenses/draft";
import {
  formatSignedCents,
  nameFor,
  positionCents,
} from "@/lib/expenses/expenseView";
import { formatCents } from "@/lib/expenses/split";
import { useGroupExpenses } from "@/lib/expenses/useGroupExpenses";
import { useAuth } from "@/providers/AuthProvider";
import { useRouter } from "expo-router";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

// Types
type Props = {
  groupId: number;
  members: Member[];
};

// How many recent expenses to show before "See all"
const RECENT_COUNT = 3;

// Component
export function GroupExpensesSection({ groupId, members }: Props) {
  const router = useRouter();
  const { colors, typography, spacing, sizes } = useTheme();
  const { user } = useAuth();
  const currentUserId = user?.id ?? "";
  const { expenses, isLoading, error, reload } = useGroupExpenses(
    String(groupId),
  );
  const recent = expenses.slice(0, RECENT_COUNT);

  return (
    <View style={{ gap: spacing.md }}>
      {/* Heading and See all */}
      <View style={styles.headingRow}>
        <Text style={[typography.heading, { color: colors.text }]}>
          Expenses
        </Text>
        {expenses.length > 0 && (
          <Pressable
            accessibilityRole="button"
            hitSlop={12}
            onPress={() =>
              router.push({
                pathname: "/expenses",
                params: { groupId: String(groupId) },
              })
            }
          >
            <Text style={[typography.body, { color: colors.primary }]}>
              See all
            </Text>
          </Pressable>
        )}
      </View>

      {isLoading ? (
        <ActivityIndicator color={colors.primary} />
      ) : error ? (
        <View style={{ gap: spacing.md }}>
          <Banner tone="danger" message={error} />
          <Button title="Try again" variant="secondary" onPress={reload} />
        </View>
      ) : recent.length === 0 ? (
        <Text style={[typography.caption, { color: colors.textMuted }]}>
          No expenses yet. Add the first one.
        </Text>
      ) : (
        <Card style={styles.card}>
          {recent.map((expense, index) => {
            const position = positionCents(expense, currentUserId);
            const payerName = nameFor(members, expense.payerId, currentUserId);
            return (
              <Pressable
                key={expense.id}
                accessibilityRole="button"
                accessibilityLabel={`${expense.description}, ${payerName} paid ${formatCents(expense.amountCents)}`}
                onPress={() =>
                  router.push({
                    pathname: "/expense/[id]",
                    params: { id: expense.id },
                  })
                }
                style={[
                  styles.row,
                  { minHeight: sizes.minTouchTarget + 20, gap: spacing.md },
                  index > 0 && {
                    borderTopWidth: StyleSheet.hairlineWidth,
                    borderTopColor: colors.border,
                  },
                ]}
              >
                <View style={styles.rowText}>
                  <Text style={[typography.body, { color: colors.text }]}>
                    {expense.description}
                  </Text>
                  <Text
                    style={[typography.caption, { color: colors.textMuted }]}
                  >
                    {payerName} paid {formatCents(expense.amountCents)}
                  </Text>
                </View>
                {position === 0 ? (
                  <Text
                    style={[typography.caption, { color: colors.textMuted }]}
                  >
                    not involved
                  </Text>
                ) : (
                  <Text
                    style={[
                      typography.heading,
                      styles.tabular,
                      {
                        color:
                          position > 0 ? colors.successText : colors.danger,
                      },
                    ]}
                  >
                    {formatSignedCents(position)}
                  </Text>
                )}
              </Pressable>
            );
          })}
        </Card>
      )}

      <Button
        title="Add expense"
        onPress={() =>
          router.push({
            pathname: "/expense/add",
            params: { groupId: String(groupId) },
          })
        }
      />
    </View>
  );
}

// Static styles
const styles = StyleSheet.create({
  headingRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  card: { paddingVertical: 0 },
  row: { flexDirection: "row", alignItems: "center" },
  rowText: { flex: 1, gap: 2 },
  tabular: { fontVariant: ["tabular-nums"] },
});
