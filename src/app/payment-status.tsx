/*
 * Author: Daniel Carpintero
 * Date: 2026-12-08
 *
 * Payment Status screen (screen 3.5).
 * Displays settlement information and allows participants
 * to confirm receipt or cancel a pending settlement.
 */

import { useTheme } from "@/constants/theme";
import { useAuth } from "@/providers/AuthProvider";
import { supabase } from "@/utils/supabase";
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

type SettlementDetails = {
  id: number;
  amount_cents: number;
  from_user: string;
  to_user: string;
  group_id: number;
  status: string;
  confirmed_at: string | null;
};

export default function PaymentStatusScreen() {
  const { settlementId } = useLocalSearchParams<{
    settlementId: string;
  }>();

  const { user } = useAuth();
  const router = useRouter();
  const { colors, typography, spacing, radius } = useTheme();

  const [settlement, setSettlement] = useState<SettlementDetails | null>(null);
  const [payerName, setPayerName] = useState("Payer");
  const [recipientName, setRecipientName] = useState("Recipient");
  const [groupName, setGroupName] = useState("Group");
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadSettlement = useCallback(async () => {
    if (!user || !settlementId) {
      setError("Settlement information is missing.");
      setIsLoading(false);
      return;
    }

    try {
      setError(null);

      const id = Number(settlementId);

      if (!Number.isInteger(id) || id <= 0) {
        throw new Error("Invalid settlement ID.");
      }

      const { data, error: settlementError } = await supabase
        .from("settlements")
        .select("*")
        .eq("id", id)
        .single();

      if (settlementError) throw settlementError;

      if (data.from_user !== user.id && data.to_user !== user.id) {
        throw new Error("You are not a participant in this settlement.");
      }

      setSettlement(data);

      const [payerResult, recipientResult, groupResult] = await Promise.all([
        supabase
          .from("profiles")
          .select("full_name")
          .eq("id", data.from_user)
          .single(),

        supabase
          .from("profiles")
          .select("full_name")
          .eq("id", data.to_user)
          .single(),

        supabase.from("groups").select("name").eq("id", data.group_id).single(),
      ]);

      if (payerResult.error) throw payerResult.error;
      if (recipientResult.error) throw recipientResult.error;
      if (groupResult.error) throw groupResult.error;

      setPayerName(payerResult.data.full_name || "Payer");
      setRecipientName(recipientResult.data.full_name || "Recipient");
      setGroupName(groupResult.data.name || "Group");
    } catch (err) {
      console.error("Error loading payment status:", err);
      setError("Unable to load payment information. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }, [user, settlementId]);

  useEffect(() => {
    loadSettlement();
  }, [loadSettlement]);

  function formatMoney(amountCents: number) {
    return (amountCents / 100).toLocaleString("en-CA", {
      style: "currency",
      currency: "CAD",
    });
  }

  async function updateStatus(newStatus: "confirmed" | "cancelled") {
    if (!settlement || !user) return;

    try {
      setError(null);
      setIsUpdating(true);

      const updates =
        newStatus === "confirmed"
          ? {
              status: newStatus,
              confirmed_at: new Date().toISOString(),
            }
          : {
              status: newStatus,
            };

      const { data, error: updateError } = await supabase
        .from("settlements")
        .update(updates)
        .eq("id", settlement.id)
        .eq("status", "pending")
        .select("*")
        .single();

      if (updateError) throw updateError;

      setSettlement(data);
    } catch (err) {
      console.error("Error updating settlement:", err);
      setError(
        "Unable to update payment status. It may have already been updated.",
      );
      await loadSettlement();
    } finally {
      setIsUpdating(false);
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
          Loading payment status...
        </Text>
      </View>
    );
  }

  if (error && !settlement) {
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
        <Text style={[typography.body, { color: colors.danger }]}>{error}</Text>

        <Pressable
          onPress={() => router.back()}
          style={{ marginTop: spacing.lg }}
        >
          <Text style={[typography.label, { color: colors.primary }]}>
            Go back
          </Text>
        </Pressable>
      </View>
    );
  }

  if (!settlement) return null;

  const isPayer = user?.id === settlement.from_user;
  const isRecipient = user?.id === settlement.to_user;
  const isPending = settlement.status === "pending";
  const isConfirmed = settlement.status === "confirmed";
  const isCancelled = settlement.status === "cancelled";

  const statusColor = isConfirmed
    ? colors.success
    : isCancelled
      ? colors.danger
      : colors.primary;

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
        Payment status
      </Text>

      <Text
        style={[
          typography.body,
          { color: colors.textMuted, marginBottom: spacing.xl },
        ]}
      >
        View the details and current status of this settlement.
      </Text>

      {error && (
        <View
          style={[styles.errorCard, { backgroundColor: colors.dangerTint }]}
        >
          <Text style={[typography.body, { color: colors.danger }]}>
            {error}
          </Text>
        </View>
      )}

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
        <Text style={[typography.label, { color: colors.textMuted }]}>
          Settlement amount
        </Text>

        <Text
          style={[
            typography.amount,
            { color: colors.text, marginTop: spacing.sm },
          ]}
        >
          {formatMoney(settlement.amount_cents)}
        </Text>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <Text style={[typography.label, { color: colors.textMuted }]}>
          Group
        </Text>

        <Text
          style={[
            typography.body,
            { color: colors.text, marginTop: spacing.xs },
          ]}
        >
          {groupName}
        </Text>

        <Text
          style={[
            typography.label,
            { color: colors.textMuted, marginTop: spacing.lg },
          ]}
        >
          From
        </Text>

        <Text
          style={[
            typography.body,
            { color: colors.text, marginTop: spacing.xs },
          ]}
        >
          {payerName}
        </Text>

        <Text
          style={[
            typography.label,
            { color: colors.textMuted, marginTop: spacing.lg },
          ]}
        >
          To
        </Text>

        <Text
          style={[
            typography.body,
            { color: colors.text, marginTop: spacing.xs },
          ]}
        >
          {recipientName}
        </Text>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <Text style={[typography.label, { color: colors.textMuted }]}>
          Current status
        </Text>

        <Text
          style={[
            typography.heading,
            {
              color: statusColor,
              marginTop: spacing.sm,
              textTransform: "capitalize",
            },
          ]}
        >
          {settlement.status}
        </Text>

        {isConfirmed && settlement.confirmed_at && (
          <Text
            style={[
              typography.caption,
              { color: colors.textMuted, marginTop: spacing.sm },
            ]}
          >
            Confirmed on{" "}
            {new Date(settlement.confirmed_at).toLocaleDateString("en-CA")}
          </Text>
        )}
      </View>

      {isPending && (
        <View style={{ marginTop: spacing.xl }}>
          <Text
            style={[
              typography.body,
              { color: colors.textMuted, marginBottom: spacing.lg },
            ]}
          >
            {isRecipient
              ? "Confirm once you have received the e-transfer."
              : isPayer
                ? "Your payment is awaiting confirmation from the recipient."
                : ""}
          </Text>

          {isRecipient && (
            <Pressable
              onPress={() => updateStatus("confirmed")}
              disabled={isUpdating}
              style={[
                styles.button,
                {
                  backgroundColor: colors.success,
                  borderRadius: radius.button,
                  opacity: isUpdating ? 0.6 : 1,
                },
              ]}
            >
              {isUpdating ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={[typography.heading, { color: "#FFFFFF" }]}>
                  Confirm payment received
                </Text>
              )}
            </Pressable>
          )}

          {(isPayer || isRecipient) && (
            <Pressable
              onPress={() => updateStatus("cancelled")}
              disabled={isUpdating}
              style={[
                styles.button,
                {
                  backgroundColor: colors.danger,
                  borderRadius: radius.button,
                  marginTop: spacing.md,
                  opacity: isUpdating ? 0.6 : 1,
                },
              ]}
            >
              <Text style={[typography.heading, { color: "#FFFFFF" }]}>
                Cancel settlement
              </Text>
            </Pressable>
          )}
        </View>
      )}

      {isConfirmed && (
        <Text
          style={[
            typography.body,
            {
              color: colors.success,
              marginTop: spacing.xl,
              textAlign: "center",
            },
          ]}
        >
          This payment has been confirmed.
        </Text>
      )}

      {isCancelled && (
        <Text
          style={[
            typography.body,
            {
              color: colors.danger,
              marginTop: spacing.xl,
              textAlign: "center",
            },
          ]}
        >
          This settlement has been cancelled.
        </Text>
      )}

      <Pressable
        onPress={() => router.back()}
        style={[
          styles.backButton,
          {
            borderColor: colors.border,
            borderRadius: radius.button,
            marginTop: spacing.xl,
          },
        ]}
      >
        <Text style={[typography.label, { color: colors.text }]}>Go back</Text>
      </Pressable>
    </ScrollView>
  );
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
  divider: {
    height: 1,
    marginVertical: 20,
  },
  button: {
    minHeight: 52,
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
  },
  backButton: {
    minHeight: 52,
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
    borderWidth: 1,
  },
  errorCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
});
