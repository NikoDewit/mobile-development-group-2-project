/*
 * Author: Daniel Carpintero
 * Date: 2026-12-08
 *
 * Balances overview screen (screen 3.1).
 * Displays the logged-in user's total outstanding debts and credits,
 * along with each group member's net balance.
 *
 * Retrieves group memberships, expenses, expense splits and settlements
 * from Supabase, then uses calculateBalances() to determine balances.
 *
 * Users can select a member to open their individual balance screen.
 * Recipients can view and open pending incoming payments.
 * Automatically refreshes when the screen regains focus.
 * Supports loading, error and empty states.
 */

import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useTheme } from "@/constants/theme";
import { calculateBalances } from "@/lib/balances/calculateBalances";
import { useAuth } from "@/providers/AuthProvider";
import { supabase } from "@/utils/supabase";

type PersonBalance = {
  userId: string;
  name: string;
  balanceCents: number;
};

type IncomingPayment = {
  id: number;
  amountCents: number;
  payerName: string;
  groupName: string;
};

export default function BalancesScreen() {
  const { user } = useAuth();
  const { colors, typography, spacing, radius } = useTheme();
  const router = useRouter();

  const [people, setPeople] = useState<PersonBalance[]>([]);
  const [incomingPayments, setIncomingPayments] = useState<IncomingPayment[]>(
    [],
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Tracks whether the screen has completed its first load.
  const hasLoaded = useRef(false);

  const loadBalances = useCallback(async () => {
    if (!user) {
      setPeople([]);
      setIncomingPayments([]);
      setIsLoading(false);
      return;
    }

    try {
      setError(null);

      // Retrieve pending settlements addressed to the current user.
      const { data: pendingPayments, error: pendingError } = await supabase
        .from("settlements")
        .select("id, amount_cents, from_user, group_id")
        .eq("to_user", user.id)
        .eq("status", "pending");

      if (pendingError) throw pendingError;

      // Retrieve payer names and group names for incoming payments.
      const payerIds = [
        ...new Set((pendingPayments ?? []).map((payment) => payment.from_user)),
      ];

      const paymentGroupIds = [
        ...new Set((pendingPayments ?? []).map((payment) => payment.group_id)),
      ];

      let payerProfiles: { id: string; full_name: string | null }[] = [];
      let paymentGroups: { id: number; name: string }[] = [];

      if (payerIds.length > 0) {
        const { data, error: payerError } = await supabase
          .from("profiles")
          .select("id, full_name")
          .in("id", payerIds);

        if (payerError) throw payerError;
        payerProfiles = data ?? [];
      }

      if (paymentGroupIds.length > 0) {
        const { data, error: groupError } = await supabase
          .from("groups")
          .select("id, name")
          .in("id", paymentGroupIds);

        if (groupError) throw groupError;
        paymentGroups = data ?? [];
      }

      const payerMap = new Map(
        payerProfiles.map((profile) => [profile.id, profile.full_name]),
      );

      const groupMap = new Map(
        paymentGroups.map((group) => [group.id, group.name]),
      );

      const formattedPayments = (pendingPayments ?? []).map((payment) => ({
        id: payment.id,
        amountCents: payment.amount_cents,
        payerName: payerMap.get(payment.from_user) || "Group member",
        groupName: groupMap.get(payment.group_id) || "Group",
      }));

      setIncomingPayments(formattedPayments);

      // Retrieve groups the current user belongs to.
      const { data: memberships, error: membershipError } = await supabase
        .from("group_members")
        .select("group_id")
        .eq("user_id", user.id);

      if (membershipError) throw membershipError;

      const groupIds = [
        ...new Set((memberships ?? []).map((item) => item.group_id)),
      ];

      if (groupIds.length === 0) {
        setPeople([]);
        return;
      }

      // Retrieve expenses belonging to those groups.
      const { data: expenses, error: expensesError } = await supabase
        .from("expenses")
        .select("*")
        .in("group_id", groupIds);

      if (expensesError) throw expensesError;

      const expenseIds = (expenses ?? []).map((expense) => expense.id);

      // Retrieve splits belonging to those expenses.
      let splits: Awaited<ReturnType<typeof fetchSplits>> = [];

      if (expenseIds.length > 0) {
        splits = await fetchSplits(expenseIds);
      }

      // Retrieve settlements belonging to those groups.
      const { data: settlements, error: settlementsError } = await supabase
        .from("settlements")
        .select("*")
        .in("group_id", groupIds);

      if (settlementsError) throw settlementsError;

      // Calculate balances separately for each group.
      const personTotals = new Map<string, number>();

      for (const groupId of groupIds) {
        const result = calculateBalances(
          groupId,
          expenses ?? [],
          splits,
          settlements ?? [],
        );

        for (const debt of result.debts) {
          // The current user owes this person.
          if (debt.fromUser === user.id) {
            personTotals.set(
              debt.toUser,
              (personTotals.get(debt.toUser) ?? 0) + debt.amountCents,
            );
          }

          // This person owes the current user.
          if (debt.toUser === user.id) {
            personTotals.set(
              debt.fromUser,
              (personTotals.get(debt.fromUser) ?? 0) - debt.amountCents,
            );
          }
        }
      }

      // Remove people whose debts and credits cancel out.
      const balances = Array.from(personTotals.entries()).filter(
        ([, amount]) => amount !== 0,
      );

      if (balances.length === 0) {
        setPeople([]);
        return;
      }

      // Retrieve names for people with outstanding balances.
      const userIds = balances.map(([userId]) => userId);

      const { data: profiles, error: profilesError } = await supabase
        .from("profiles")
        .select("id, full_name")
        .in("id", userIds);

      if (profilesError) throw profilesError;

      const profileMap = new Map(
        (profiles ?? []).map((profile) => [profile.id, profile.full_name]),
      );

      const formattedPeople = balances
        .map(([userId, balanceCents]) => ({
          userId,
          name: profileMap.get(userId) || "Group member",
          balanceCents,
        }))
        .sort((a, b) => Math.abs(b.balanceCents) - Math.abs(a.balanceCents));

      setPeople(formattedPeople);
    } catch (err) {
      console.error("Error loading balances:", err);
      setError("Unable to load balances. Please try again.");
    }
  }, [user]);

  // Automatically refresh whenever the Balances screen gains focus.
  // This also runs when returning from the Payment Status screen.
  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      const load = async () => {
        if (!hasLoaded.current) {
          setIsLoading(true);
        }

        await loadBalances();

        if (isActive) {
          setIsLoading(false);
          hasLoaded.current = true;
        }
      };

      void load();

      return () => {
        isActive = false;
      };
    }, [loadBalances]),
  );

  // Refresh balances when the user pulls down.
  async function handleRefresh() {
    setIsRefreshing(true);

    try {
      await loadBalances();
    } finally {
      setIsRefreshing(false);
    }
  }

  // Positive balance = the person owes you.
  // Negative balance = you owe the person.
  const totalOwed = people
    .filter((person) => person.balanceCents < 0)
    .reduce((total, person) => total + Math.abs(person.balanceCents), 0);

  const totalOwe = people
    .filter((person) => person.balanceCents > 0)
    .reduce((total, person) => total + person.balanceCents, 0);

  function formatMoney(amountCents: number) {
    return (amountCents / 100).toLocaleString("en-CA", {
      style: "currency",
      currency: "CAD",
    });
  }

  if (isLoading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text
          style={[
            typography.body,
            { color: colors.textMuted, marginTop: spacing.md },
          ]}
        >
          Loading balances...
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{
        padding: spacing.screen,
        paddingBottom: spacing.xxl,
      }}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={handleRefresh}
          tintColor={colors.primary}
        />
      }
    >
      <Text
        style={[
          typography.display,
          { color: colors.text, marginBottom: spacing.xs },
        ]}
      >
        Balances
      </Text>

      <Text
        style={[
          typography.body,
          { color: colors.textMuted, marginBottom: spacing.xl },
        ]}
      >
        Keep track of who owes whom.
      </Text>

      {error && (
        <View
          style={[
            styles.errorCard,
            {
              backgroundColor: colors.dangerTint,
              borderRadius: radius.card,
              marginBottom: spacing.lg,
            },
          ]}
        >
          <Text style={{ color: colors.danger }}>{error}</Text>

          <Pressable onPress={handleRefresh}>
            <Text
              style={{
                color: colors.danger,
                fontWeight: "600",
                marginTop: spacing.sm,
              }}
            >
              Try again
            </Text>
          </Pressable>
        </View>
      )}

      {/* Balance summary cards */}
      <View style={styles.summaryRow}>
        <View
          style={[
            styles.summaryCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radius.card,
              marginRight: spacing.sm,
            },
          ]}
        >
          <Text style={[typography.label, { color: colors.textMuted }]}>
            You owe
          </Text>

          <Text
            style={[
              typography.title,
              { color: colors.danger, marginTop: spacing.sm },
            ]}
          >
            {formatMoney(totalOwe)}
          </Text>
        </View>

        <View
          style={[
            styles.summaryCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radius.card,
              marginLeft: spacing.sm,
            },
          ]}
        >
          <Text style={[typography.label, { color: colors.textMuted }]}>
            You are owed
          </Text>

          <Text
            style={[
              typography.title,
              { color: colors.success, marginTop: spacing.sm },
            ]}
          >
            {formatMoney(totalOwed)}
          </Text>
        </View>
      </View>

      {/* Incoming pending payments */}
      <Text
        style={[
          typography.heading,
          {
            color: colors.text,
            marginTop: spacing.xl,
            marginBottom: spacing.md,
          },
        ]}
      >
        Incoming payments
      </Text>

      {incomingPayments.length === 0 ? (
        <View
          style={[
            styles.emptyCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radius.card,
              marginBottom: spacing.md,
            },
          ]}
        >
          <Text
            style={[
              typography.body,
              { color: colors.textMuted, textAlign: "center" },
            ]}
          >
            No pending payments waiting for you.
          </Text>
        </View>
      ) : (
        incomingPayments.map((payment) => (
          <Pressable
            key={payment.id}
            onPress={() =>
              router.push({
                pathname: "/payment-status",
                params: { settlementId: String(payment.id) },
              })
            }
            style={({ pressed }) => [
              styles.personCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radius.card,
                opacity: pressed ? 0.7 : 1,
              },
            ]}
          >
            <View style={styles.personInfo}>
              <Text style={[typography.heading, { color: colors.text }]}>
                {payment.payerName}
              </Text>

              <Text
                style={[
                  typography.caption,
                  {
                    color: colors.textMuted,
                    marginTop: spacing.xs,
                  },
                ]}
              >
                {payment.groupName} · Pending payment
              </Text>
            </View>

            <View style={styles.personAmount}>
              <Text style={[typography.heading, { color: colors.success }]}>
                {formatMoney(payment.amountCents)}
              </Text>

              <Text
                style={{
                  color: colors.textMuted,
                  fontSize: 18,
                  marginLeft: spacing.sm,
                }}
              >
                ›
              </Text>
            </View>
          </Pressable>
        ))
      )}

      {/* Individual outstanding balances */}
      <Text
        style={[
          typography.heading,
          {
            color: colors.text,
            marginTop: spacing.xl,
            marginBottom: spacing.md,
          },
        ]}
      >
        Outstanding balances
      </Text>

      {people.length === 0 && !error ? (
        <View
          style={[
            styles.emptyCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radius.card,
            },
          ]}
        >
          <Text
            style={[
              typography.heading,
              { color: colors.text, marginBottom: spacing.sm },
            ]}
          >
            All settled up!
          </Text>

          <Text
            style={[
              typography.body,
              { color: colors.textMuted, textAlign: "center" },
            ]}
          >
            You don't have any outstanding balances right now.
          </Text>
        </View>
      ) : (
        people.map((person) => {
          const isOwed = person.balanceCents < 0;

          return (
            <Pressable
              key={person.userId}
              onPress={() => router.push(`/balance/${person.userId}`)}
              style={({ pressed }) => [
                styles.personCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderRadius: radius.card,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <View style={styles.personInfo}>
                <Text style={[typography.heading, { color: colors.text }]}>
                  {person.name}
                </Text>

                <Text
                  style={[
                    typography.caption,
                    {
                      color: colors.textMuted,
                      marginTop: spacing.xs,
                    },
                  ]}
                >
                  {isOwed ? "Owes you" : "You owe"}
                </Text>
              </View>

              <View style={styles.personAmount}>
                <Text
                  style={[
                    typography.heading,
                    {
                      color: isOwed ? colors.success : colors.danger,
                    },
                  ]}
                >
                  {formatMoney(Math.abs(person.balanceCents))}
                </Text>

                <Text
                  style={{
                    color: colors.textMuted,
                    fontSize: 18,
                    marginLeft: spacing.sm,
                  }}
                >
                  ›
                </Text>
              </View>
            </Pressable>
          );
        })
      )}
    </ScrollView>
  );
}

// Retrieve expense splits for a list of expense IDs.
async function fetchSplits(expenseIds: number[]) {
  const { data, error } = await supabase
    .from("expense_splits")
    .select("*")
    .in("expense_id", expenseIds);

  if (error) throw error;

  return data ?? [];
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  summaryRow: {
    flexDirection: "row",
  },
  summaryCard: {
    flex: 1,
    borderWidth: 1,
    padding: 16,
    minHeight: 110,
    justifyContent: "center",
  },
  emptyCard: {
    borderWidth: 1,
    padding: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  errorCard: {
    padding: 16,
  },
  personCard: {
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 76,
  },
  personInfo: {
    flex: 1,
  },
  personAmount: {
    flexDirection: "row",
    alignItems: "center",
  },
});
