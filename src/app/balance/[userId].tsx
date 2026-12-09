/*
 * Author: Daniel Carpintero
 * Date: 2026-12-08
 *
 * Individual balance screen (screen 3.2).
 * Displays the outstanding balance between the logged-in user
 * and another group member across their shared groups.
 *
 * Retrieves group memberships, expenses, splits, settlements
 * and profile information from Supabase.
 *
 * Displays the member's e-transfer email when available.
 * Provides navigation to the Settle Up screen.
 */

import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useTheme } from "@/constants/theme";
import { calculateBalances } from "@/lib/balances/calculateBalances";
import { useAuth } from "@/providers/AuthProvider";
import { supabase } from "@/utils/supabase";

type MemberProfile = {
  id: string;
  full_name: string | null;
  etransfer_email: string | null;
};

export default function BalanceWithPersonScreen() {
  const { userId } = useLocalSearchParams<{ userId: string }>();
  const { user } = useAuth();
  const { colors, typography, spacing, radius } = useTheme();
  const router = useRouter();

  const [profile, setProfile] = useState<MemberProfile | null>(null);
  const [balanceCents, setBalanceCents] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadBalance = useCallback(async () => {
    if (!user || !userId) return;

    try {
      setError(null);

      // Retrieve the current user's groups.
      const { data: myMemberships, error: myMembershipError } = await supabase
        .from("group_members")
        .select("group_id")
        .eq("user_id", user.id);

      if (myMembershipError) throw myMembershipError;

      // Retrieve the selected member's groups.
      const { data: theirMemberships, error: theirMembershipError } =
        await supabase
          .from("group_members")
          .select("group_id")
          .eq("user_id", userId);

      if (theirMembershipError) throw theirMembershipError;

      const myGroupIds = new Set(
        (myMemberships ?? []).map((item) => item.group_id),
      );

      const sharedGroupIds = [
        ...new Set(
          (theirMemberships ?? [])
            .map((item) => item.group_id)
            .filter((groupId) => myGroupIds.has(groupId)),
        ),
      ];

      // Retrieve the selected member's profile.
      const { data: memberProfile, error: profileError } = await supabase
        .from("profiles")
        .select("id, full_name, etransfer_email")
        .eq("id", userId)
        .single();

      if (profileError) throw profileError;

      setProfile(memberProfile);

      if (sharedGroupIds.length === 0) {
        setBalanceCents(0);
        return;
      }

      // Retrieve expenses in shared groups.
      const { data: expenses, error: expensesError } = await supabase
        .from("expenses")
        .select("*")
        .in("group_id", sharedGroupIds);

      if (expensesError) throw expensesError;

      const expenseIds = (expenses ?? []).map((expense) => expense.id);

      // Retrieve expense splits.
      let splits: Awaited<ReturnType<typeof fetchSplits>> = [];

      if (expenseIds.length > 0) {
        splits = await fetchSplits(expenseIds);
      }

      // Retrieve settlements in shared groups.
      const { data: settlements, error: settlementsError } = await supabase
        .from("settlements")
        .select("*")
        .in("group_id", sharedGroupIds);

      if (settlementsError) throw settlementsError;

      // Calculate debts separately for each shared group.
      let totalBalance = 0;

      for (const groupId of sharedGroupIds) {
        const result = calculateBalances(
          groupId,
          expenses ?? [],
          splits,
          settlements ?? [],
        );

        for (const debt of result.debts) {
          if (debt.fromUser === user.id && debt.toUser === userId) {
            // The current user owes the selected member.
            totalBalance -= debt.amountCents;
          }

          if (debt.fromUser === userId && debt.toUser === user.id) {
            // The selected member owes the current user.
            totalBalance += debt.amountCents;
          }
        }
      }

      setBalanceCents(totalBalance);
    } catch (err) {
      console.error("Error loading individual balance:", err);
      setError("Unable to load this balance. Please try again.");
    }
  }, [user, userId]);

  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      await loadBalance();
      setIsLoading(false);
    };

    load();
  }, [loadBalance]);

  function formatMoney(amountCents: number) {
    return (amountCents / 100).toLocaleString("en-CA", {
      style: "currency",
      currency: "CAD",
    });
  }

  const isOwed = balanceCents > 0;
  const isOwing = balanceCents < 0;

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
          Loading balance...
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
    >
      {error && (
        <View
          style={[styles.errorCard, { backgroundColor: colors.dangerTint }]}
        >
          <Text style={{ color: colors.danger }}>{error}</Text>
          <Pressable onPress={loadBalance}>
            <Text
              style={{
                color: colors.danger,
                marginTop: spacing.sm,
                fontWeight: "600",
              }}
            >
              Try again
            </Text>
          </Pressable>
        </View>
      )}

      <Text
        style={[
          typography.display,
          { color: colors.text, marginBottom: spacing.xl },
        ]}
      >
        {profile?.full_name || "Group member"}
      </Text>

      <View
        style={[
          styles.balanceCard,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderRadius: radius.card,
          },
        ]}
      >
        <Text style={[typography.label, { color: colors.textMuted }]}>
          {isOwed
            ? "They owe you"
            : isOwing
              ? "You owe them"
              : "You're all settled up"}
        </Text>

        <Text
          style={[
            typography.amount,
            {
              color: isOwed
                ? colors.success
                : isOwing
                  ? colors.danger
                  : colors.text,
              marginTop: spacing.md,
            },
          ]}
        >
          {formatMoney(Math.abs(balanceCents))}
        </Text>

        <Text
          style={[
            typography.body,
            {
              color: colors.textMuted,
              marginTop: spacing.md,
              textAlign: "center",
            },
          ]}
        >
          {isOwed
            ? `${profile?.full_name || "This member"} owes you money.`
            : isOwing
              ? `You owe ${profile?.full_name || "this member"} money.`
              : "There are no outstanding balances between you."}
        </Text>
      </View>

      {profile?.etransfer_email && (
        <View
          style={[
            styles.emailCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radius.card,
              marginTop: spacing.lg,
            },
          ]}
        >
          <Text style={[typography.label, { color: colors.textMuted }]}>
            E-transfer email
          </Text>

          <Text
            style={[
              typography.body,
              { color: colors.text, marginTop: spacing.sm },
            ]}
          >
            {profile.etransfer_email}
          </Text>
        </View>
      )}

      {balanceCents !== 0 && (
        <Pressable
          onPress={() =>
            router.push({
              pathname: "/settle-up",
              params: {
                userId,
                amountCents: String(Math.abs(balanceCents)),
              },
            })
          }
          style={({ pressed }) => [
            styles.button,
            {
              backgroundColor: colors.primary,
              borderRadius: radius.button,
              marginTop: spacing.xl,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
        >
          <Text style={[typography.heading, { color: colors.onPrimary }]}>
            Settle Up
          </Text>
        </Pressable>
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
  balanceCard: {
    borderWidth: 1,
    padding: 24,
    alignItems: "center",
  },
  emailCard: {
    borderWidth: 1,
    padding: 16,
  },
  errorCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  button: {
    minHeight: 52,
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
  },
});
