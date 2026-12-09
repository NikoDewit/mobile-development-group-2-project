/*
 * Author: Daniel Carpintero
 * Date: 2026-12-09
 *
 * Home dashboard (screens 1.4 and 1.5).
 * Displays the current user's outstanding balances, groups and recent activity.
 *
 * Uses the existing group service and balance calculation so Home
 * stays consistent with the Balances screen.
 */

import { GroupCard } from "@/components/GroupCard";
import { radius, typography, useTheme } from "@/constants/theme";
import { calculateBalances } from "@/lib/balances/calculateBalances";
import { useAuth } from "@/providers/AuthProvider";
import { getMyGroups, type Group } from "@/services/groups";
import { supabase } from "@/utils/supabase";
import { Ionicons } from "@expo/vector-icons";
import { Stack, useFocusEffect, useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type RecentExpense = {
  id: number;
  group_id: number;
  description: string;
  amount_cents: number;
  spent_on: string;
  created_at: string;
};

export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { colors, typography, spacing, radius, sizes } = useTheme();

  const styles = useMemo(() => createStyles(colors), [colors]);

  const [groups, setGroups] = useState<Group[]>([]);
  const [recentExpenses, setRecentExpenses] = useState<RecentExpense[]>([]);
  const [youOweCents, setYouOweCents] = useState(0);
  const [youAreOwedCents, setYouAreOwedCents] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load Home data from the existing services and Supabase tables.
  const loadHome = useCallback(async () => {
    if (!user) {
      setGroups([]);
      setRecentExpenses([]);
      setYouOweCents(0);
      setYouAreOwedCents(0);
      setIsLoading(false);
      return;
    }

    try {
      setError(null);

      // Load the groups and members the current user belongs to.
      const groupResult = await getMyGroups();

      if (groupResult.error) {
        throw new Error(groupResult.error);
      }

      const myGroups = groupResult.data ?? [];
      setGroups(myGroups);

      const groupIds = myGroups.map((group) => group.id);

      // No groups means there are no balances or recent expenses.
      if (groupIds.length === 0) {
        setRecentExpenses([]);
        setYouOweCents(0);
        setYouAreOwedCents(0);
        return;
      }

      // Load expenses belonging to the user's groups.
      const { data: expenses, error: expensesError } = await supabase
        .from("expenses")
        .select("*")
        .in("group_id", groupIds)
        .order("created_at", { ascending: false });

      if (expensesError) throw expensesError;

      const expenseRows = expenses ?? [];
      const expenseIds = expenseRows.map((expense) => expense.id);

      // Load the individual shares for each expense.
      let splits: Awaited<ReturnType<typeof fetchSplits>> = [];

      if (expenseIds.length > 0) {
        splits = await fetchSplits(expenseIds);
      }

      // Only confirmed settlements reduce outstanding balances.
      const { data: settlements, error: settlementsError } = await supabase
        .from("settlements")
        .select("*")
        .in("group_id", groupIds);

      if (settlementsError) throw settlementsError;

      let oweTotal = 0;
      let owedTotal = 0;

      // Calculate each group separately using the existing balance logic.
      for (const groupId of groupIds) {
        const result = calculateBalances(
          groupId,
          expenseRows,
          splits,
          settlements ?? [],
        );

        for (const debt of result.debts) {
          if (debt.fromUser === user.id) {
            oweTotal += debt.amountCents;
          }

          if (debt.toUser === user.id) {
            owedTotal += debt.amountCents;
          }
        }
      }

      setYouOweCents(oweTotal);
      setYouAreOwedCents(owedTotal);

      // Keep the five most recent expenses.
      setRecentExpenses(expenseRows.slice(0, 5));
    } catch (err) {
      console.error("Error loading Home dashboard:", err);
      setError("Unable to load your Home dashboard. Pull down to try again.");
    }
  }, [user]);

  // Refresh Home whenever the user returns to the tab.
  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      async function load() {
        setIsLoading(true);
        await loadHome();

        if (isActive) {
          setIsLoading(false);
        }
      }

      load();

      return () => {
        isActive = false;
      };
    }, [loadHome]),
  );

  // Pull-to-refresh handler.
  async function handleRefresh() {
    setIsRefreshing(true);
    await loadHome();
    setIsRefreshing(false);
  }

  // Format cents as Canadian dollars.
  function formatMoney(amountCents: number) {
    return (amountCents / 100).toLocaleString("en-CA", {
      style: "currency",
      currency: "CAD",
    });
  }

  // Format the expense date for the activity list.
  function formatDate(value: string) {
    const date = new Date(`${value}T00:00:00`);

    if (Number.isNaN(date.getTime())) {
      return value;
    }

    return date.toLocaleDateString("en-CA", {
      month: "short",
      day: "numeric",
    });
  }

  const groupNames = useMemo(
    () => new Map(groups.map((group) => [group.id, group.name])),
    [groups],
  );

  // Loading state.
  if (isLoading) {
    return (
      <View style={styles.centered}>
        <Stack.Screen options={{ headerShown: false }} />

        <ActivityIndicator size="large" color={colors.primary} />

        <Text style={[typography.body, styles.loadingText]}>
          Loading your Home...
        </Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <Stack.Screen options={{ headerShown: false }} />

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Home</Text>
            <Text style={styles.subtitle}>Your groups at a glance</Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open groups"
            onPress={() => router.push("/(tabs)/groups")}
            style={styles.headerButton}
          >
            <Ionicons
              name="people-outline"
              size={sizes.icon}
              color={colors.primary}
            />
          </Pressable>
        </View>

        {/* Error state */}
        {error && (
          <View style={styles.errorCard}>
            <Text style={[typography.body, { color: colors.danger }]}>
              {error}
            </Text>

            <Pressable onPress={handleRefresh}>
              <Text
                style={[
                  typography.label,
                  { color: colors.danger, marginTop: spacing.sm },
                ]}
              >
                Try again
              </Text>
            </Pressable>
          </View>
        )}

        {/* Balance summary */}
        <Text style={styles.sectionTitle}>Your balances</Text>

        <View style={styles.balanceRow}>
          <View style={[styles.balanceCard, { marginRight: spacing.sm }]}>
            <View style={styles.balanceLabelRow}>
              <Ionicons
                name="arrow-up-circle-outline"
                size={18}
                color={colors.danger}
              />

              <Text style={styles.balanceLabel}>You owe</Text>
            </View>

            <Text style={[styles.balanceAmount, { color: colors.danger }]}>
              {formatMoney(youOweCents)}
            </Text>
          </View>

          <View style={[styles.balanceCard, { marginLeft: spacing.sm }]}>
            <View style={styles.balanceLabelRow}>
              <Ionicons
                name="arrow-down-circle-outline"
                size={18}
                color={colors.success}
              />

              <Text style={styles.balanceLabel}>You are owed</Text>
            </View>

            <Text style={[styles.balanceAmount, { color: colors.success }]}>
              {formatMoney(youAreOwedCents)}
            </Text>
          </View>
        </View>

        {/* Groups */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Your groups</Text>

          <Pressable onPress={() => router.push("/(tabs)/groups")} hitSlop={8}>
            <Text style={styles.link}>See all</Text>
          </Pressable>
        </View>

        {groups.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons
              name="people-outline"
              size={30}
              color={colors.textMuted}
            />

            <Text style={styles.emptyTitle}>No groups yet</Text>

            <Text style={styles.emptyText}>
              Create or join a group to start sharing expenses with others.
            </Text>

            <Pressable
              style={styles.primaryButton}
              onPress={() => router.push("/create-group")}
            >
              <Text style={styles.primaryButtonText}>Create a group</Text>
            </Pressable>
          </View>
        ) : (
          groups.slice(0, 3).map((group) => (
            <GroupCard
              key={group.id}
              group={group}
              onPress={() =>
                router.push({
                  pathname: "/groups/[id]",
                  params: { id: String(group.id), from: "home" },
                })
              }
            />
          ))
        )}

        {/* Recent activity */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent activity</Text>

          <Pressable onPress={() => router.push("/expenses")} hitSlop={8}>
            <Text style={styles.link}>See all</Text>
          </Pressable>
        </View>

        {recentExpenses.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons
              name="receipt-outline"
              size={28}
              color={colors.textMuted}
            />

            <Text style={styles.emptyTitle}>No recent activity</Text>

            <Text style={styles.emptyText}>
              Expenses added to your groups will appear here.
            </Text>
          </View>
        ) : (
          <View style={styles.activityCard}>
            {recentExpenses.map((expense, index) => (
              <Pressable
                key={expense.id}
                onPress={() => router.push(`/groups/${expense.group_id}`)}
                style={({ pressed }) => [
                  styles.activityRow,
                  index < recentExpenses.length - 1 && styles.activityDivider,
                  { opacity: pressed ? 0.65 : 1 },
                ]}
              >
                <View style={styles.activityIcon}>
                  <Ionicons
                    name="receipt-outline"
                    size={20}
                    color={colors.primary}
                  />
                </View>

                <View style={styles.activityInfo}>
                  <Text numberOfLines={1} style={styles.activityTitle}>
                    {expense.description || "Expense"}
                  </Text>

                  <Text numberOfLines={1} style={styles.activityMeta}>
                    {groupNames.get(expense.group_id) ?? "Group"} ·{" "}
                    {formatDate(expense.spent_on)}
                  </Text>
                </View>

                <Text style={styles.activityAmount}>
                  {formatMoney(expense.amount_cents)}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

// Fetch the shares for the selected expenses.
async function fetchSplits(expenseIds: number[]) {
  const { data, error } = await supabase
    .from("expense_splits")
    .select("*")
    .in("expense_id", expenseIds);

  if (error) throw error;

  return data ?? [];
}

// Theme-aware styles.
function createStyles(colors: ReturnType<typeof useTheme>["colors"]) {
  return StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      padding: 20,
      paddingBottom: 36,
    },
    centered: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.background,
    },
    loadingText: {
      color: colors.textMuted,
      marginTop: 12,
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 24,
    },
    title: {
      ...typography.display,
      color: colors.text,
    },
    subtitle: {
      ...typography.body,
      color: colors.textMuted,
      marginTop: 4,
    },
    headerButton: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.primaryTint,
    },
    errorCard: {
      backgroundColor: colors.dangerTint,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 16,
      marginBottom: 20,
    },
    sectionHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginTop: 28,
      marginBottom: 14,
    },
    sectionTitle: {
      ...typography.heading,
      color: colors.text,
      marginBottom: 14,
    },
    link: {
      ...typography.label,
      color: colors.primary,
    },
    balanceRow: {
      flexDirection: "row",
    },
    balanceCard: {
      flex: 1,
      minHeight: 112,
      justifyContent: "center",
      padding: 14,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    balanceLabelRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    balanceLabel: {
      ...typography.label,
      color: colors.textMuted,
    },
    balanceAmount: {
      ...typography.title,
      marginTop: 12,
    },
    emptyCard: {
      alignItems: "center",
      padding: 22,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      gap: 8,
    },
    emptyTitle: {
      ...typography.heading,
      color: colors.text,
    },
    emptyText: {
      ...typography.body,
      color: colors.textMuted,
      textAlign: "center",
    },
    primaryButton: {
      minHeight: 44,
      paddingHorizontal: 18,
      borderRadius: radius.button,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
      marginTop: 8,
    },
    primaryButtonText: {
      ...typography.label,
      color: colors.onPrimary,
    },
    activityCard: {
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: radius.card,
      overflow: "hidden",
    },
    activityRow: {
      flexDirection: "row",
      alignItems: "center",
      padding: 14,
      minHeight: 70,
    },
    activityDivider: {
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
    },
    activityIcon: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.primaryTint,
      alignItems: "center",
      justifyContent: "center",
      marginRight: 12,
    },
    activityInfo: {
      flex: 1,
      marginRight: 8,
    },
    activityTitle: {
      ...typography.label,
      color: colors.text,
    },
    activityMeta: {
      ...typography.caption,
      color: colors.textMuted,
      marginTop: 4,
    },
    activityAmount: {
      ...typography.label,
      color: colors.text,
    },
  });
}
