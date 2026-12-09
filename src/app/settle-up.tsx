/*
 * Author: Daniel Carpintero
 * Date: 2026-12-08
 *
 * Settle Up screen (screen 3.3).
 * Allows users to submit a settlement for an outstanding balance
 * with another group member.
 *
 * Displays shared groups and their outstanding balances.
 * Users can enter a settlement amount and submit it to Supabase.
 * New settlements are saved with pending status until confirmed.
 */

import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { useTheme } from "@/constants/theme";
import { calculateBalances } from "@/lib/balances/calculateBalances";
import { useAuth } from "@/providers/AuthProvider";
import { supabase } from "@/utils/supabase";

type GroupBalance = {
  groupId: number;
  groupName: string;
  fromUser: string;
  toUser: string;
  amountCents: number;
};

export default function SettleUpScreen() {
  const { userId } = useLocalSearchParams<{
    userId: string;
    amountCents?: string;
  }>();

  const { user } = useAuth();
  const { colors, typography, spacing, radius } = useTheme();
  const router = useRouter();

  const [groupBalances, setGroupBalances] = useState<GroupBalance[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<GroupBalance | null>(null);
  const [amount, setAmount] = useState("");
  const [memberName, setMemberName] = useState("Group member");
  const [etransferEmail, setEtransferEmail] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const loadData = useCallback(async () => {
    if (!user || !userId) return;

    try {
      setError(null);

      // Retrieve both users' group memberships.
      const { data: myMemberships, error: myMembershipError } = await supabase
        .from("group_members")
        .select("group_id")
        .eq("user_id", user.id);

      if (myMembershipError) throw myMembershipError;

      const { data: theirMemberships, error: theirMembershipError } =
        await supabase
          .from("group_members")
          .select("group_id")
          .eq("user_id", userId);

      if (theirMembershipError) throw theirMembershipError;

      const myGroupIds = new Set(
        (myMemberships ?? []).map((membership) => membership.group_id),
      );

      const sharedGroupIds = [
        ...new Set(
          (theirMemberships ?? [])
            .map((membership) => membership.group_id)
            .filter((groupId) => myGroupIds.has(groupId)),
        ),
      ];

      // Retrieve the shared group names.
      if (sharedGroupIds.length === 0) {
        setGroupBalances([]);
        return;
      }

      const { data: groups, error: groupsError } = await supabase
        .from("groups")
        .select("id, name")
        .in("id", sharedGroupIds);

      if (groupsError) throw groupsError;

      // Retrieve expenses, splits and settlements.
      const { data: expenses, error: expensesError } = await supabase
        .from("expenses")
        .select("*")
        .in("group_id", sharedGroupIds);

      if (expensesError) throw expensesError;

      const expenseIds = (expenses ?? []).map((expense) => expense.id);

      let splits: Awaited<ReturnType<typeof fetchSplits>> = [];

      if (expenseIds.length > 0) {
        splits = await fetchSplits(expenseIds);
      }

      const { data: settlements, error: settlementsError } = await supabase
        .from("settlements")
        .select("*")
        .in("group_id", sharedGroupIds);

      if (settlementsError) throw settlementsError;

      // Calculate the outstanding balance for each shared group.
      const balances: GroupBalance[] = [];

      for (const group of groups ?? []) {
        const result = calculateBalances(
          group.id,
          expenses ?? [],
          splits,
          settlements ?? [],
        );

        for (const debt of result.debts) {
          if (
            (debt.fromUser === user.id && debt.toUser === userId) ||
            (debt.fromUser === userId && debt.toUser === user.id)
          ) {
            balances.push({
              groupId: group.id,
              groupName: group.name,
              fromUser: debt.fromUser,
              toUser: debt.toUser,
              amountCents: debt.amountCents,
            });
          }
        }
      }

      setGroupBalances(balances);

      if (balances.length > 0) {
        setSelectedGroup(balances[0]);
        setAmount((balances[0].amountCents / 100).toFixed(2));
      }

      // Retrieve the other member's profile.
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("full_name, etransfer_email")
        .eq("id", userId)
        .single();

      if (profileError) throw profileError;

      setMemberName(profile.full_name || "Group member");
      setEtransferEmail(profile.etransfer_email);
    } catch (err) {
      console.error("Error loading settlement information:", err);
      setError("Unable to load settlement information. Please try again.");
    }
  }, [user, userId]);

  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      await loadData();
      setIsLoading(false);
    };

    load();
  }, [loadData]);

  function formatMoney(amountCents: number) {
    return (amountCents / 100).toLocaleString("en-CA", {
      style: "currency",
      currency: "CAD",
    });
  }

  async function handleSubmit() {
    if (!user || !userId || !selectedGroup) return;

    const amountCents = Math.round(Number(amount) * 100);

    if (!Number.isFinite(amountCents) || amountCents <= 0) {
      setError("Please enter a valid settlement amount.");
      return;
    }

    if (amountCents > selectedGroup.amountCents) {
      setError(
        `The amount cannot exceed ${formatMoney(selectedGroup.amountCents)}.`,
      );
      return;
    }

    try {
      setError(null);
      setIsSubmitting(true);
      const { data: settlement, error: insertError } = await supabase
        .from("settlements")
        .insert({
          group_id: selectedGroup.groupId,
          from_user: selectedGroup.fromUser,
          to_user: selectedGroup.toUser,
          amount_cents: amountCents,
          status: "pending",
        })
        .select("id")
        .single();

      if (insertError) throw insertError;

      // Only the person making the payment needs the e-transfer handoff.
      if (selectedGroup.fromUser === user.id) {
        router.push({
          pathname: "/etransfer",
          params: {
            userId: selectedGroup.toUser,
            amountCents: String(amountCents),
            settlementId: String(settlement.id),
          },
        });
      } else {
        setSuccess(true);
      }
    } catch (err) {
      console.error("Error submitting settlement:", err);
      setError("Unable to submit settlement. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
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
          Loading settlement...
        </Text>
      </View>
    );
  }

  if (success) {
    return (
      <View
        style={[
          styles.centered,
          {
            backgroundColor: colors.background,
            padding: spacing.screen,
          },
        ]}
      >
        <Text
          style={[
            typography.title,
            { color: colors.success, textAlign: "center" },
          ]}
        >
          Settlement submitted
        </Text>

        <Text
          style={[
            typography.body,
            {
              color: colors.textMuted,
              textAlign: "center",
              marginTop: spacing.md,
            },
          ]}
        >
          Your settlement request has been saved as pending. It will remain
          pending until the other person confirms the payment.
        </Text>

        <Pressable
          onPress={() => router.back()}
          style={[
            styles.button,
            {
              backgroundColor: colors.primary,
              borderRadius: radius.button,
              marginTop: spacing.xl,
            },
          ]}
        >
          <Text style={[typography.heading, { color: colors.onPrimary }]}>
            Back to Balance
          </Text>
        </Pressable>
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
      <Text
        style={[
          typography.title,
          { color: colors.text, marginBottom: spacing.sm },
        ]}
      >
        Settle up with {memberName}
      </Text>

      <Text
        style={[
          typography.body,
          {
            color: colors.textMuted,
            marginBottom: spacing.xl,
          },
        ]}
      >
        Select a group and enter the amount you want to settle.
      </Text>

      {error && (
        <View
          style={[styles.errorCard, { backgroundColor: colors.dangerTint }]}
        >
          <Text style={{ color: colors.danger }}>{error}</Text>
        </View>
      )}

      {groupBalances.length === 0 ? (
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radius.card,
            },
          ]}
        >
          <Text
            style={[
              typography.body,
              { color: colors.textMuted, textAlign: "center" },
            ]}
          >
            There are no outstanding balances to settle with this member.
          </Text>
        </View>
      ) : (
        <>
          <Text
            style={[
              typography.label,
              { color: colors.text, marginBottom: spacing.md },
            ]}
          >
            Select a group
          </Text>

          {groupBalances.map((group) => {
            const isSelected = selectedGroup?.groupId === group.groupId;

            return (
              <Pressable
                key={group.groupId}
                onPress={() => {
                  setSelectedGroup(group);
                  setAmount((group.amountCents / 100).toFixed(2));
                  setError(null);
                }}
                style={[
                  styles.groupCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: isSelected ? colors.primary : colors.border,
                    borderRadius: radius.card,
                  },
                ]}
              >
                <View style={styles.groupRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={[typography.heading, { color: colors.text }]}>
                      {group.groupName}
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
                      {group.fromUser === user?.id ? "You owe" : "They owe you"}
                    </Text>
                  </View>

                  <Text style={[typography.heading, { color: colors.text }]}>
                    {formatMoney(group.amountCents)}
                  </Text>
                </View>
              </Pressable>
            );
          })}

          {selectedGroup && (
            <>
              <Text
                style={[
                  typography.label,
                  {
                    color: colors.text,
                    marginTop: spacing.xl,
                    marginBottom: spacing.sm,
                  },
                ]}
              >
                Settlement amount (CAD)
              </Text>

              <TextInput
                value={amount}
                onChangeText={setAmount}
                keyboardType="decimal-pad"
                placeholder="0.00"
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.amountInput,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderRadius: radius.input,
                    color: colors.text,
                  },
                ]}
              />

              <Text
                style={[
                  typography.caption,
                  {
                    color: colors.textMuted,
                    marginTop: spacing.sm,
                  },
                ]}
              >
                Maximum amount: {formatMoney(selectedGroup.amountCents)}
              </Text>

              {etransferEmail && (
                <View
                  style={[
                    styles.emailCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      borderRadius: radius.card,
                      marginTop: spacing.xl,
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
                    {etransferEmail}
                  </Text>
                </View>
              )}

              <Pressable
                onPress={handleSubmit}
                disabled={isSubmitting}
                style={({ pressed }) => [
                  styles.button,
                  {
                    backgroundColor: colors.primary,
                    borderRadius: radius.button,
                    marginTop: spacing.xl,
                    opacity: pressed || isSubmitting ? 0.7 : 1,
                  },
                ]}
              >
                {isSubmitting ? (
                  <ActivityIndicator color={colors.onPrimary} />
                ) : (
                  <Text
                    style={[typography.heading, { color: colors.onPrimary }]}
                  >
                    Submit Settlement
                  </Text>
                )}
              </Pressable>
            </>
          )}
        </>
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
  card: {
    borderWidth: 1,
    padding: 20,
  },
  groupCard: {
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
  },
  groupRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  amountInput: {
    borderWidth: 1,
    padding: 16,
    fontSize: 20,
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
