/*
 * File: budget.tsx
 * Author: Douglas Dickens
 * Date: 2026-12-09
 *
 * Budget tab (screen 4.1). Takes no props; Expo Router renders it when the Budget tab is selected.
 * Lists one card per group the signed-in user belongs to, showing current-period spending against the limit.
 * Data comes from getBudgetOverview and reloads whenever the tab regains focus, so changes saved on 4.3
 * appear immediately. Tapping a card opens the detail screen (4.2) when a budget exists, or the set budget
 * form (4.3) when it does not. Loading, error and no-groups states are all handled.
 */

import { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useTheme } from "@/constants/theme";
import { Card } from "@/components/Card";
import { ProgressBar } from "@/components/ProgressBar";
import { ErrorBanner } from "@/components/ErrorBanner";
import { getBudgetOverview, GroupBudget } from "@/services/budgets";
import { formatCents, periodLabel } from "@/lib/expenses/budgets/budgetStatus";

// Screen
export default function BudgetScreen() {
  const { colors, typography, spacing } = useTheme();
  const router = useRouter();

  // State
  const [items, setItems] = useState<GroupBudget[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

    // Data loading
  const load = useCallback(async () => {
    const result = await getBudgetOverview();
    setError(result.error);
    if (result.data) setItems(result.data);
    setIsLoading(false);
    setIsRefreshing(false);
  }, []);

  // reload every time the tab is shown (e.g. coming back from 4.3)
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

    // Navigation
  function openGroup(item: GroupBudget) {
    const groupId = String(item.group.id);
    if (item.status) router.push({ pathname: "/budget/[groupId]", params: { groupId } });
    else router.push({ pathname: "/budget/edit", params: { groupId } });
  }

    // Loading state
  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

    // One card
  function renderItem({ item }: { item: GroupBudget }) {
    const { group, status } = item;
    return (
      <Card onPress={() => openGroup(item)} style={{ marginBottom: spacing.md }}>
        <Text style={[typography.heading, { color: colors.text }]}>{group.name}</Text>
        {status ? (
          <>
            <Text style={[typography.caption, { color: colors.textMuted, marginTop: spacing.xs }]}>
              {formatCents(status.spentCents)} of {formatCents(status.limitCents)} · {periodLabel(status.period)}
            </Text>
            <View style={{ marginVertical: spacing.sm }}>
              <ProgressBar percent={status.percent} />
            </View>
            <Text style={[typography.label, { color: status.level === "over" ? colors.danger : colors.text }]}>
              {status.remainingCents >= 0
                ? `${formatCents(status.remainingCents)} left`
                : `${formatCents(-status.remainingCents)} over`}
            </Text>
          </>
        ) : (
          <Text style={[typography.label, { color: colors.primary, marginTop: spacing.xs }]}>
            Set a budget
          </Text>
        )}
      </Card>
    );
  }

    // List
  return (
    <FlatList
      data={items}
      keyExtractor={(item) => String(item.group.id)}
      renderItem={renderItem}
      contentContainerStyle={{ padding: spacing.lg }}
      ListHeaderComponent={error ? <ErrorBanner message={error} /> : undefined}
      ListEmptyComponent={
        <Text style={[typography.body, { color: colors.textMuted, textAlign: "center" }]}>
          Join or create a group to start a budget.
        </Text>
      }
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={() => {
            setIsRefreshing(true);
            load();
          }}
        />
      }
    />
  );
}

// Styles
const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
});