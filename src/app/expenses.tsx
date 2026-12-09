/*
 * File: expenses.tsx
 * Author: Niko
 *
 * The expense history screen for one group (Figma 2.6), opened from Group details.
 * It takes the group in the URL (for example /expenses?groupId=3); without one it uses the
 * user's most recent group.
 * Shows the group's expenses grouped by date, newest first, with filter chips (All, You paid,
 * Category), the count and total, and for each expense whether you owe or lent. One filter is
 * active at a time. Tapping a row opens the expense detail screen. It also shows loading, error,
 * "no expenses yet" and "nothing matches" states.
 * Colours, text styles and shared components come from theme.ts and components/.
 */

import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Chip } from "@/components/Chip";
import { Banner } from "@/components/expenses/Banner";
import { SpendingChart } from "@/components/expenses/SpendingChart";
import { fonts, useTheme } from "@/constants/theme";
import { formatShortDate, parseISODate } from "@/lib/expenses/draft";
import {
  filterExpenses,
  formatSignedCents,
  groupByDate,
  nameFor,
  positionCents,
  totalCents,
  uniqueCategories,
  type ExpenseFilter,
} from "@/lib/expenses/expenseView";
import { spendingByCategory } from "@/lib/expenses/spendingByCategory";
import { formatCents } from "@/lib/expenses/split";
import { useExpenseGroup } from "@/lib/expenses/useExpenseGroup";
import { useGroupExpenses } from "@/lib/expenses/useGroupExpenses";
import { useAuth } from "@/providers/AuthProvider";
import { getMyGroups } from "@/services/groups";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

// Types
type FilterKey = "all" | "paid" | "category";

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: "all", label: "All" },
  { key: "paid", label: "You paid" },
  { key: "category", label: "Category" },
];

// Screen
export default function ExpensesScreen() {
  const router = useRouter();
  const { colors, typography, spacing, sizes } = useTheme();
  // Opened with /expenses?groupId=3
  const { groupId } = useLocalSearchParams<{ groupId?: string }>();
  const { user } = useAuth();
  const currentUserId = user?.id ?? "";

  // Without a groupId in the URL, use the most recent group
  const [fallbackId, setFallbackId] = useState("");
  const [isResolving, setIsResolving] = useState(!groupId);
  useEffect(() => {
    if (groupId) return;
    let cancelled = false;

    async function pickGroup() {
      const result = await getMyGroups();
      if (cancelled) return;
      const first = result.data?.[0];
      if (first) setFallbackId(String(first.id));
      setIsResolving(false);
    }

    void pickGroup();
    return () => {
      cancelled = true;
    };
  }, [groupId]);
  const activeGroupId = groupId ?? fallbackId;

  const {
    group,
    isLoading: groupLoading,
    error: groupError,
  } = useExpenseGroup(activeGroupId);
  const { expenses, isLoading, error, reload } =
    useGroupExpenses(activeGroupId);

  const [filterKey, setFilterKey] = useState<FilterKey>("all");
  const [category, setCategory] = useState<string | null>(null);

  // One filter is active at a time
  const filter: ExpenseFilter =
    filterKey === "category"
      ? { kind: "category", category }
      : filterKey === "paid"
        ? { kind: "paid" }
        : { kind: "all" };

  const visible = filterExpenses(expenses, filter, currentUserId);
  const sections = groupByDate(visible);

  // Filter chips, category chips and the count / total line
  const header = (
    <View style={{ gap: spacing.md, marginBottom: spacing.sm }}>
      {expenses.length > 0 && (
        <SpendingChart data={spendingByCategory(expenses)} />
      )}

      <View style={[styles.chipRow, { gap: spacing.sm }]}>
        {FILTERS.map(({ key, label }) => (
          <Chip
            key={key}
            label={label}
            selected={filterKey === key}
            onPress={() => {
              setFilterKey(key);
              if (key !== "category") setCategory(null);
            }}
          />
        ))}
      </View>

      {filterKey === "category" && (
        <View style={[styles.chipRow, { gap: spacing.sm }]}>
          {uniqueCategories(expenses).map((name) => (
            <Chip
              key={name}
              label={name}
              selected={category === name}
              onPress={() => setCategory(category === name ? null : name)}
            />
          ))}
        </View>
      )}

      <View style={styles.summary}>
        <Text style={[typography.caption, { color: colors.textMuted }]}>
          {visible.length} {visible.length === 1 ? "expense" : "expenses"}
        </Text>
        <Text style={[typography.caption, { color: colors.textMuted }]}>
          Total {formatCents(totalCents(visible))}
        </Text>
      </View>
    </View>
  );

  // Shown when the list is empty
  const empty =
    expenses.length === 0 ? (
      <View style={[styles.empty, { gap: spacing.sm }]}>
        <Text style={[typography.heading, { color: colors.text }]}>
          No expenses yet
        </Text>
        <Text style={[typography.caption, { color: colors.textMuted }]}>
          Add the first one for {group?.name ?? "this group"}.
        </Text>
        <Button
          title="Add expense"
          style={styles.emptyButton}
          onPress={() =>
            router.push({
              pathname: "/expense/add",
              params: { groupId: activeGroupId },
            })
          }
        />
      </View>
    ) : (
      <View style={styles.empty}>
        <Text style={[typography.caption, { color: colors.textMuted }]}>
          No expenses match this filter.
        </Text>
      </View>
    );

  // Loading, error and no-group states
  if (isLoading || groupLoading || isResolving) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  const loadError = error ?? groupError;
  if (loadError) {
    return (
      <View
        style={[
          styles.screen,
          {
            backgroundColor: colors.background,
            padding: spacing.screen,
            gap: spacing.lg,
          },
        ]}
      >
        <Banner tone="danger" message={loadError} />
        <Button title="Try again" variant="secondary" onPress={reload} />
      </View>
    );
  }

  if (!group) {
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
        <Text style={[typography.heading, { color: colors.text }]}>
          No group found
        </Text>
        <Button
          title="Back"
          variant="secondary"
          onPress={() => router.back()}
        />
      </View>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ title: `${group.name} expenses` }} />
      <FlatList
        data={sections}
        keyExtractor={(section) => section.date}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        contentContainerStyle={{
          padding: spacing.screen,
          paddingBottom: spacing.xxl,
        }}
        renderItem={({ item: section }) => (
          <View>
            {/* Date heading, as in the Figma ("OCT 12") */}
            <Text
              style={[
                typography.caption,
                styles.dateHeading,
                { color: colors.textMuted, marginTop: spacing.lg },
              ]}
            >
              {formatShortDate(parseISODate(section.date)).toUpperCase()}
            </Text>
            <Card style={styles.sectionCard}>
              {section.data.map((expense, index) => {
                const position = positionCents(expense, currentUserId);
                const payerName = nameFor(
                  group.members,
                  expense.payerId,
                  currentUserId,
                );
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
                        style={[
                          typography.caption,
                          { color: colors.textMuted },
                        ]}
                      >
                        {payerName} paid {formatCents(expense.amountCents)}
                      </Text>
                    </View>
                    {position === 0 ? (
                      <Text
                        style={[
                          typography.caption,
                          { color: colors.textMuted },
                        ]}
                      >
                        not involved
                      </Text>
                    ) : (
                      <View style={styles.amountBlock}>
                        <Text
                          style={[
                            typography.caption,
                            { color: colors.textMuted },
                          ]}
                        >
                          {position > 0 ? "you lent" : "you owe"}
                        </Text>
                        <Text
                          style={[
                            typography.heading,
                            styles.tabular,
                            {
                              color:
                                position > 0
                                  ? colors.successText
                                  : colors.danger,
                            },
                          ]}
                        >
                          {formatSignedCents(position)}
                        </Text>
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </Card>
          </View>
        )}
      />
    </View>
  );
}

// Static styles
const styles = StyleSheet.create({
  screen: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  chipRow: { flexDirection: "row", flexWrap: "wrap" },
  summary: { flexDirection: "row", justifyContent: "space-between" },
  dateHeading: { fontFamily: fonts.semiBold, marginBottom: 8 },
  sectionCard: { paddingVertical: 0 },
  row: { flexDirection: "row", alignItems: "center" },
  rowText: { flex: 1, gap: 2 },
  amountBlock: { alignItems: "flex-end" },
  tabular: { fontVariant: ["tabular-nums"] },
  empty: { alignItems: "center", paddingVertical: 40 },
  emptyButton: { alignSelf: "stretch", marginTop: 8 },
});
