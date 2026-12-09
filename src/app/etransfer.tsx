/*
 * Author: Daniel Carpintero
 * Date: 2026-12-08
 *
 * E-transfer handoff screen (screen 3.4).
 * Displays payment information to help users send an e-transfer.
 */

import { useTheme } from "@/constants/theme";
import { useAuth } from "@/providers/AuthProvider";
import { supabase } from "@/utils/supabase";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Pressable,
    ScrollView,
    Share,
    StyleSheet,
    Text,
    View,
} from "react-native";

export default function ETransferScreen() {
  const { userId, amountCents, settlementId } = useLocalSearchParams<{
    userId: string;
    amountCents: string;
    settlementId: string;
  }>();

  const router = useRouter();
  const { user } = useAuth();
  const { colors, typography, spacing, radius } = useTheme();

  const [recipientName, setRecipientName] = useState("");
  const [etransferEmail, setEtransferEmail] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadRecipient() {
      if (!userId) {
        setError("Recipient information is missing.");
        setIsLoading(false);
        return;
      }

      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("full_name, etransfer_email")
          .eq("id", userId)
          .single();

        if (error) throw error;

        setRecipientName(data.full_name || "Group member");
        setEtransferEmail(data.etransfer_email || "");
      } catch (err) {
        console.error("Error loading recipient:", err);
        setError("Unable to load recipient information.");
      } finally {
        setIsLoading(false);
      }
    }

    loadRecipient();
  }, [userId]);

  const formatMoney = (value: string) => {
    return (Number(value) / 100).toLocaleString("en-CA", {
      style: "currency",
      currency: "CAD",
    });
  };

  async function handleShareEmail() {
    if (!etransferEmail) {
      setError("No e-transfer email is available.");
      return;
    }

    try {
      await Share.share({
        message: etransferEmail,
      });
    } catch (err) {
      console.error("Error sharing e-transfer email:", err);
      setError("Unable to share the e-transfer email.");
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
          Loading payment details...
        </Text>
      </View>
    );
  }

  if (error) {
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
        <Text style={{ color: colors.danger }}>{error}</Text>

        <Pressable
          onPress={() => router.back()}
          style={{ marginTop: spacing.lg }}
        >
          <Text style={{ color: colors.primary }}>Go back</Text>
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
        Send an e-transfer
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
        Send your payment using the recipient's e-transfer details.
      </Text>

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
          Payment amount
        </Text>

        <Text
          style={[
            typography.amount,
            {
              color: colors.text,
              marginTop: spacing.sm,
            },
          ]}
        >
          {formatMoney(amountCents || "0")}
        </Text>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <Text style={[typography.label, { color: colors.textMuted }]}>
          Recipient
        </Text>

        <Text
          style={[
            typography.body,
            {
              color: colors.text,
              marginTop: spacing.sm,
            },
          ]}
        >
          {recipientName}
        </Text>

        <Text
          style={[
            typography.label,
            {
              color: colors.textMuted,
              marginTop: spacing.lg,
            },
          ]}
        >
          E-transfer email
        </Text>

        <Text
          style={[
            typography.body,
            {
              color: colors.text,
              marginTop: spacing.sm,
            },
          ]}
        >
          {etransferEmail || "No e-transfer email provided"}
        </Text>

        {etransferEmail ? (
          <Pressable
            onPress={handleShareEmail}
            style={[
              styles.shareButton,
              {
                backgroundColor: colors.primary,
                borderRadius: radius.button,
              },
            ]}
          >
            <Text style={[typography.label, { color: colors.onPrimary }]}>
              Share e-transfer email
            </Text>
          </Pressable>
        ) : null}

        <Pressable
          onPress={() =>
            router.push({
              pathname: "/payment-status",
              params: { settlementId },
            })
          }
          disabled={!settlementId}
          style={[
            styles.shareButton,
            {
              backgroundColor: colors.primary,
              borderRadius: radius.button,
              opacity: settlementId ? 1 : 0.5,
            },
          ]}
        >
          <Text style={[typography.label, { color: colors.onPrimary }]}>
            I've sent the e-transfer
          </Text>
        </Pressable>
      </View>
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
  shareButton: {
    alignItems: "center",
    padding: 14,
    marginTop: 20,
  },
});
