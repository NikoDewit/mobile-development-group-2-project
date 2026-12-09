/*
 * File: added.tsx (expense)
 * Author: Niko
 *
 * The "Expense added" confirmation (Figma 2.5), shown after a new expense is saved.
 * It takes the new expense's id in the URL (for example /expense/added?id=12).
 * Shows a check mark, the description and amount, who paid and your share, and, when you have a
 * budget for the group and this expense pushed you to 80% or more of it, a warning banner
 * (Doug's getBudgetStatus). "Add another" starts an empty form in the same group, "Done" goes back.
 * Colours, text styles and shared components come from theme.ts and components/.
 */

import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Banner, type BannerTone } from "@/components/expenses/Banner";
import { ScreenFooter } from "@/components/expenses/ScreenFooter";
import { useTheme } from "@/constants/theme";
import type { BudgetStatus } from "@/lib/expenses/budgets/budgetStatus";
import { getBudgetStatus } from "@/lib/expenses/budgets/getBudgetStatus";
import { useExpenseDraft } from "@/lib/expenses/ExpenseDraftContext";
import { nameFor, yourShareCents } from "@/lib/expenses/expenseView";
import { formatCents } from "@/lib/expenses/split";
import { useExpense } from "@/lib/expenses/useExpense";
import { Ionicons } from "@expo/vector-icons";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

// The budget banner: nothing under 80%, a warning from 80%, red when the budget is used up
function budgetBanner(
  status: BudgetStatus,
  groupName: string,
): { tone: BannerTone; message: string } | null {
  if (status.level === "ok") return null;
  const period = status.period === "weekly" ? "weekly" : "monthly";

  if (status.level === "over") {
    const message =
      status.remainingCents < 0
        ? `You're ${formatCents(-status.remainingCents)} over your ${period} budget for ${groupName}.`
        : `You've used all of your ${period} budget for ${groupName}.`;
    return { tone: "danger", message };
  }
  return {
    tone: "warning",
    message: `You've used ${status.percent}% of your ${period} budget for ${groupName}. ${formatCents(status.remainingCents)} left.`,
  };
}

// One label and value line in the summary card
function SummaryRow({
  label,
  value,
  first,
}: {
  label: string;
  value: string;
  first?: boolean;
}) {
  const { colors, typography, spacing } = useTheme();
  return (
    <View
      style={[
        styles.summaryRow,
        { paddingVertical: spacing.md },
        !first && {
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: colors.border,
        },
      ]}
    >
      <Text style={[typography.body, { color: colors.textMuted }]}>
        {label}
      </Text>
      <Text style={[typography.body, styles.tabular, { color: colors.text }]}>
        {value}
      </Text>
    </View>
  );
}

// Screen
export default function ExpenseAddedScreen() {
  const router = useRouter();
  const { colors, typography, spacing } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { group, currentUserId, resetDraft } = useExpenseDraft();
  const { expense, isLoading, error } = useExpense(id);
  const [budget, setBudget] = useState<BudgetStatus | null>(null);

  // Look up the budget once the expense is known (the banner is optional, so a failure hides it)
  const groupId = expense?.groupId;
  useEffect(() => {
    if (!groupId) return;
    let cancelled = false;

    async function loadBudget(id: number) {
      try {
        const status = await getBudgetStatus(id);
        if (!cancelled) setBudget(status);
      } catch {
        if (!cancelled) setBudget(null);
      }
    }

    void loadBudget(Number(groupId));
    return () => {
      cancelled = true;
    };
  }, [groupId]);

  function addAnother() {
    resetDraft();
    router.replace("/expense/add");
  }

  const header = (
    <Stack.Screen
      options={{ title: "Expense added", headerBackVisible: false }}
    />
  );

  if (isLoading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        {header}
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (error || !expense) {
    return (
      <View
        style={[
          styles.center,
          {
            backgroundColor: colors.background,
            padding: spacing.screen,
            gap: spacing.lg,
          },
        ]}
      >
        {header}
        <Banner
          tone="danger"
          message={error ?? "We couldn't find the expense you just added."}
        />
        <Button title="Done" onPress={() => router.back()} />
      </View>
    );
  }

  const members = group?.members ?? [];
  const groupName = group?.name ?? "your group";
  const banner = budget ? budgetBanner(budget, groupName) : null;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {header}
      <View
        style={[styles.content, { padding: spacing.screen, gap: spacing.xl }]}
      >
        {/* Check mark, description and amount */}
        <View style={[styles.summary, { gap: spacing.sm }]}>
          <View
            style={[
              styles.checkCircle,
              { backgroundColor: colors.successTint },
            ]}
          >
            <Ionicons name="checkmark" size={36} color={colors.successText} />
          </View>
          <Text
            style={[typography.title, styles.centered, { color: colors.text }]}
          >
            {expense.description}
          </Text>
          <Text style={[typography.amount, { color: colors.text }]}>
            {formatCents(expense.amountCents)}
          </Text>
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            Added to {groupName}
          </Text>
        </View>

        <Card style={styles.card}>
          <SummaryRow
            first
            label="Paid by"
            value={nameFor(members, expense.payerId, currentUserId)}
          />
          <SummaryRow
            label="Your share"
            value={formatCents(yourShareCents(expense, currentUserId))}
          />
        </Card>

        {banner && <Banner tone={banner.tone} message={banner.message} />}
      </View>

      <ScreenFooter>
        <View style={{ gap: spacing.md }}>
          <Button
            title="Add another"
            variant="secondary"
            onPress={addAnother}
          />
          <Button title="Done" onPress={() => router.back()} />
        </View>
      </ScreenFooter>
    </View>
  );
}

// Static styles
const styles = StyleSheet.create({
  screen: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  content: { flex: 1 },
  summary: { alignItems: "center" },
  centered: { textAlign: "center" },
  checkCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  card: { paddingVertical: 0 },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  tabular: { fontVariant: ["tabular-nums"] },
});
