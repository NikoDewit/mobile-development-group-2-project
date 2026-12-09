/*
 * File: [groupId].tsx
 * Author: Douglas Dickens
 * Date: 2026-12-09
 *
 * Budget detail (screen 4.2) for a single group, identified by the groupId route param.
 * Loads the group name, the user's budget status (getBudgetStatus) and the user's expense shares for the
 * current period (getMyPeriodShares), reloading whenever the screen regains focus. Displays the amount
 * remaining, a progress bar, a warning banner at 80% and an over-budget banner at 100%, followed by the
 * list of shares that counted toward the budget. The Edit button opens the set or edit form (4.3).
 */

import { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from "react-native";
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useTheme } from "@/constants/theme";
import { Button } from "@/components/Button";
import { ProgressBar } from "@/components/ProgressBar";
import { ErrorBanner } from "@/components/ErrorBanner";
import { getGroup } from "@/services/groups";
import { getMyPeriodShares, PeriodShare } from "@/services/budgets";
import { getBudgetStatus } from "@/lib/expenses/budgets/getBudgetStatus";
import { BudgetStatus, formatCents, periodLabel } from "@/lib/expenses/budgets/budgetStatus";

// Screen
export default function BudgetDetailScreen() {
  const { colors, typography, spacing, radius } = useTheme();
  const router = useRouter();
  const { groupId } = useLocalSearchParams<{ groupId: string }>();
  const id = Number(groupId);

    // State
  const [groupName, setGroupName] = useState("Budget");
  const [status, setStatus] = useState<BudgetStatus | null>(null);
  const [shares, setShares] = useState<PeriodShare[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

    // Data loading
  const load = useCallback(async () => {
    try {
      const [group, budgetStatus] = await Promise.all([getGroup(id), getBudgetStatus(id)]);
      if (group.data) setGroupName(group.data.name);

      // budget was removed on 4.4: go back to the overview
      if (!budgetStatus) {
        router.back();
        return;
      }
      setStatus(budgetStatus);

      const shareResult = await getMyPeriodShares(id, budgetStatus.period);
      if (shareResult.data) setShares(shareResult.data);
      setError(shareResult.error);
    } catch {
      setError("Couldn't load this budget. Try again.");
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

    // Loading state
  if (isLoading || !status) {
    return (
      <View style={styles.center}>
        {error ? <ErrorBanner message={error} /> : <ActivityIndicator color={colors.primary} />}
      </View>
    );
  }

    // Warning banner (80% and 100%)
  const banner =
    status.level === "over"
      ? { bg: colors.dangerTint, fg: colors.danger, text: `You're ${formatCents(-status.remainingCents)} over your budget.` }
      : status.level === "warning"
      ? { bg: colors.warningTint, fg: colors.warningText, text: `You've used ${status.percent}% of your budget.` }
      : null;

        // Summary at the top of the list
  const header = (
    <View style={{ marginBottom: spacing.lg }}>
      <Text style={[typography.caption, { color: colors.textMuted }]}>
        {status.remainingCents >= 0 ? "Left this period" : "Over budget by"}
      </Text>
      <Text style={[typography.amount, { color: status.level === "over" ? colors.danger : colors.text }]}>
        {formatCents(Math.abs(status.remainingCents))}
      </Text>
      <Text style={[typography.caption, { color: colors.textMuted, marginBottom: spacing.sm }]}>
        {formatCents(status.spentCents)} of {formatCents(status.limitCents)} · {status.percent}% · {periodLabel(status.period)}
      </Text>
      <ProgressBar percent={status.percent} height={12} />

      {banner && (
        <View style={{ backgroundColor: banner.bg, borderRadius: radius.card, padding: spacing.md, marginTop: spacing.md }}>
          <Text style={[typography.label, { color: banner.fg }]}>{banner.text}</Text>
        </View>
      )}
      {error && <ErrorBanner message={error} />}

      <Button
        title="Edit budget"
        variant="secondary"
        onPress={() => router.push({ pathname: "/budget/edit", params: { groupId } })}
        style={{ marginTop: spacing.lg }}
      />
      <Text style={[typography.heading, { color: colors.text, marginTop: spacing.lg }]}>Counted this period</Text>
    </View>
  );

    // One share row
  function renderShare({ item }: { item: PeriodShare }) {
    return (
      <View style={[styles.row, { borderBottomColor: colors.border, paddingVertical: spacing.md }]}>
        <View style={{ flex: 1 }}>
          <Text style={[typography.body, { color: colors.text }]}>{item.description}</Text>
          <Text style={[typography.caption, { color: colors.textMuted }]}>{item.category} · {item.spentOn}</Text>
        </View>
        <Text style={[typography.label, { color: colors.text }]}>{formatCents(item.shareCents)}</Text>
      </View>
    );
  }

    // Screen layout
  return (
    <>
      <Stack.Screen options={{ title: groupName }} />
      <FlatList
        data={shares}
        keyExtractor={(item) => String(item.expenseId)}
        renderItem={renderShare}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <Text style={[typography.body, { color: colors.textMuted }]}>No expenses yet this period.</Text>
        }
        contentContainerStyle={{ padding: spacing.lg }}
      />
    </>
  );
}

// Styles
const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 16 },
  row: { flexDirection: "row", alignItems: "center", borderBottomWidth: StyleSheet.hairlineWidth },
});