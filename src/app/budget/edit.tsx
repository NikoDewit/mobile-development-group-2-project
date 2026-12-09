/*
 * File: edit.tsx
 * Author: Douglas Dickens
 * Date: 2026-12-09
 *
 * Set or edit budget form (screen 4.3) for the group given by the groupId route param.
 * On load, getMyBudget checks for an existing budget: if one exists the form is pre-filled (edit mode),
 * otherwise it starts empty (create mode). The user enters a dollar limit and picks weekly, monthly or never;
 * the amount is validated and converted to cents before saveBudget stores it. In edit mode, a Remove button
 * opens the confirmation dialog (4.4). After a save or removal, the screen returns to the previous one.
 */

import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useTheme } from "@/constants/theme";
import { Button } from "@/components/Button";
import { Chip } from "@/components/Chip";
import { TextField } from "@/components/TextField";
import { ErrorBanner } from "@/components/ErrorBanner";
import { deleteBudget, getMyBudget, saveBudget } from "@/services/budgets";
import { BudgetPeriod } from "@/lib/expenses/budgets/budgetStatus";

// Amount helpers
// "120" -> 12000, "45.5" -> 4550, "abc" -> null. Works on the text so floats never round wrong.
function dollarsToCents(text: string): number | null {
  const clean = text.trim().replace(/^\$/, "");
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return null;
  const [whole, fraction = ""] = clean.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}

function centsToDollars(cents: number): string {
  return (cents / 100).toFixed(2);
}

// Screen
export default function EditBudgetScreen() {
  const { colors, typography, spacing } = useTheme();
  const router = useRouter();
  const { groupId } = useLocalSearchParams<{ groupId: string }>();
  const id = Number(groupId);

  // State
  const [amountText, setAmountText] = useState("");
  const [period, setPeriod] = useState<BudgetPeriod>("monthly");
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [amountError, setAmountError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

    // Load existing budget (decides create vs edit mode)
  useEffect(() => {
    (async () => {
      const result = await getMyBudget(id);
      if (result.data) {
        setAmountText(centsToDollars(result.data.limitCents));
        setPeriod(result.data.period);
        setIsEditing(true);
      }
      setError(result.error);
      setIsLoading(false);
    })();
  }, [id]);

    // Save
  async function handleSave() {
    const cents = dollarsToCents(amountText);
    if (cents === null || cents <= 0) {
      setAmountError("Enter an amount like 250 or 250.00");
      return;
    }
    setAmountError(null);
    setIsSaving(true);

    const result = await saveBudget(id, cents, period);
    setIsSaving(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    router.back(); // 4.1 / 4.2 reload on focus, so they show the new limit
  }

  // TEMP remove confirmation (stands in for screen 4.4)
  function confirmRemove() {
    Alert.alert("Remove this budget?", "Spending history stays in the group; only the limit is removed.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: async () => {
          const result = await deleteBudget(id);
          if (result.error) {
            setError(result.error);
            return;
          }
          router.back();
        },
      },
    ]);
  }

  // Loading state
  if (isLoading) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

    // Form
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Stack.Screen options={{ title: isEditing ? "Edit budget" : "Set budget" }} />
      <ScrollView contentContainerStyle={{ padding: spacing.lg }} keyboardShouldPersistTaps="handled">
        {error && <ErrorBanner message={error} />}

        <TextField
          label="Budget limit"
          value={amountText}
          onChangeText={(text) => {
            setAmountText(text);
            if (amountError) setAmountError(null); // clear the error once they start fixing it
          }}
          placeholder="250.00"
          keyboardType="decimal-pad"
          hasError={!!amountError}
          errorText={amountError ?? undefined}
          helperText="Only your share of each expense counts toward this."
        />

        <Text style={[typography.label, { color: colors.text, marginTop: spacing.lg, marginBottom: spacing.sm }]}>
          Resets
        </Text>
        <View style={{ flexDirection: "row", gap: spacing.sm }}>
          <Chip label="Weekly" selected={period === "weekly"} onPress={() => setPeriod("weekly")} />
          <Chip label="Monthly" selected={period === "monthly"} onPress={() => setPeriod("monthly")} />
          <Chip label="Never" selected={period === "never"} onPress={() => setPeriod("never")} />
        </View>

        <Button
          title={isEditing ? "Save changes" : "Set budget"}
          onPress={handleSave}
          isLoading={isSaving}
          style={{ marginTop: spacing.xl ?? spacing.lg }}
        />
        {isEditing && (
          <Button
            title="Remove budget"
            variant="ghost"
            onPress={confirmRemove}
            style={{ marginTop: spacing.sm }}
          />
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}