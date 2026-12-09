/*
 * File: add.tsx (expense)
 * Author: Niko
 *
 * The Add expense form (Figma 2.1), opened as a modal from the group screen or Home.
 * It takes an optional groupId in the URL (for example /expense/add?groupId=banff) to preset the group.
 * It edits the shared expense draft: amount, description, payer, split, date and category.
 * Save expense stays disabled until the amount and description are filled. Paid by, Split and
 * Category open their own screens; the date moves one day at a time with arrows.
 * On save it builds the record with buildExpensePayload and hands it to services/expenses.ts.
 * Colours, text styles and shared components come from theme.ts and components/.
 */

import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Banner } from "@/components/expenses/Banner";
import { ScreenFooter } from "@/components/expenses/ScreenFooter";
import { TextField } from "@/components/TextField";
import { useTheme } from "@/constants/theme";
import {
  addDays,
  buildExpensePayload,
  formatShortDate,
  isDraftReady,
  memberLabel,
  sanitizeAmountInput,
} from "@/lib/expenses/draft";
import { useExpenseDraft } from "@/lib/expenses/ExpenseDraftContext";
import { CURRENT_USER_ID, GROUPS, getGroup } from "@/lib/expenses/mockData";
import { toCents } from "@/lib/expenses/split";
import { createExpense } from "@/services/expenses";
import { Ionicons } from "@expo/vector-icons";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

// Types
type RowProps = {
  label: string;
  value: string;
  onPress?: () => void;
  disabled?: boolean;
};

// One row of the card: a label on the left, the current value on the right
function FormRow({ label, value, onPress, disabled }: RowProps) {
  const { colors, typography, sizes } = useTheme();

  return (
    <Pressable
      accessibilityRole={onPress ? "button" : "text"}
      accessibilityLabel={`${label}: ${value}`}
      disabled={!onPress || disabled}
      onPress={onPress}
      style={[
        styles.row,
        { minHeight: sizes.inputHeight, borderBottomColor: colors.border },
      ]}
    >
      <Text style={[typography.body, { color: colors.textMuted }]}>
        {label}
      </Text>
      <View style={styles.rowValue}>
        <Text
          style={[
            typography.body,
            { color: disabled ? colors.textMuted : colors.text },
          ]}
        >
          {value}
        </Text>
        {onPress && (
          <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
        )}
      </View>
    </Pressable>
  );
}

// Moves the date one day at a time (works the same on Android and iOS)
function DateRow({
  date,
  onChange,
}: {
  date: Date;
  onChange: (date: Date) => void;
}) {
  const { colors, typography, sizes } = useTheme();

  return (
    <View
      style={[
        styles.row,
        { minHeight: sizes.inputHeight, borderBottomColor: colors.border },
      ]}
    >
      <Text style={[typography.body, { color: colors.textMuted }]}>Date</Text>
      <View style={styles.rowValue}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Previous day"
          onPress={() => onChange(addDays(date, -1))}
          style={[
            styles.stepButton,
            { width: sizes.minTouchTarget, height: sizes.minTouchTarget },
          ]}
        >
          <Ionicons name="chevron-back" size={20} color={colors.text} />
        </Pressable>
        <Text
          style={[typography.body, styles.dateText, { color: colors.text }]}
        >
          {formatShortDate(date)}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Next day"
          onPress={() => onChange(addDays(date, 1))}
          style={[
            styles.stepButton,
            { width: sizes.minTouchTarget, height: sizes.minTouchTarget },
          ]}
        >
          <Ionicons name="chevron-forward" size={20} color={colors.text} />
        </Pressable>
      </View>
    </View>
  );
}

// Screen
export default function AddExpenseScreen() {
  const router = useRouter();
  const { colors, typography, spacing } = useTheme();
  // Opened from a group screen: /expense/add?groupId=banff
  const { groupId } = useLocalSearchParams<{ groupId?: string }>();
  const { draft, updateDraft } = useExpenseDraft();
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Preset the group when the screen is opened from one
  useEffect(() => {
    if (
      groupId &&
      groupId !== draft.groupId &&
      GROUPS.some((g) => g.id === groupId)
    ) {
      updateDraft({ groupId, payerId: CURRENT_USER_ID });
    }
  }, [groupId, draft.groupId, updateDraft]);

  const group = getGroup(draft.groupId);
  const payer =
    group.members.find((m) => m.id === draft.payerId) ?? group.members[0];
  const hasAmount = toCents(draft.amountText) > 0;
  const ready = isDraftReady(draft);
  const splitLabel = `${draft.split && draft.split.mode !== "equal" ? "Custom" : "Equal"} · ${group.members.length} people`;

  async function handleSave() {
    const payload = buildExpensePayload(
      draft,
      group.members.map((m) => m.id),
    );
    if (!payload) return;

    setIsSaving(true);
    setSaveError(null);
    try {
      // Step 5 also shows the "Expense added" screen (2.5) here instead of going back
      await createExpense(payload);
      router.back();
    } catch {
      setSaveError(
        "Couldn't save the expense. Check your connection and try again.",
      );
      setIsSaving(false);
    }
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Stack.Screen
        options={{
          headerLeft: () => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close without saving"
              onPress={() => router.back()}
              hitSlop={12}
            >
              <Ionicons name="close" size={24} color={colors.text} />
            </Pressable>
          ),
        }}
      />
      <ScrollView
        contentContainerStyle={{ padding: spacing.screen, gap: spacing.xl }}
        keyboardShouldPersistTaps="handled"
      >
        {saveError && <Banner tone="danger" message={saveError} />}

        {/* Amount */}
        <View style={styles.amountBlock}>
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            Amount (CAD)
          </Text>
          <View style={styles.amountRow}>
            <Text style={[typography.amount, { color: colors.text }]}>$</Text>
            <TextInput
              accessibilityLabel="Amount in Canadian dollars"
              keyboardType="decimal-pad"
              placeholder="0.00"
              placeholderTextColor={colors.textMuted}
              value={draft.amountText}
              onChangeText={(text) =>
                updateDraft({ amountText: sanitizeAmountInput(text) })
              }
              style={[
                typography.amount,
                styles.amountInput,
                { color: colors.text },
              ]}
            />
          </View>
        </View>

        {/* Description (the database allows 1 to 100 characters) */}
        <TextField
          label="Description"
          placeholder="What was it for?"
          maxLength={100}
          value={draft.description}
          onChangeText={(description) => updateDraft({ description })}
        />

        {/* Group, payer, split, date, category */}
        <Card style={styles.rowsCard}>
          <FormRow label="Group" value={group.name} />
          <FormRow
            label="Paid by"
            value={memberLabel(payer, CURRENT_USER_ID)}
            onPress={() => router.push("../expense/payer")}
          />
          <FormRow
            label="Split"
            value={splitLabel}
            disabled={!hasAmount}
            onPress={() => router.push("../expense/split")}
          />
          <DateRow
            date={draft.date}
            onChange={(date) => updateDraft({ date })}
          />
          <FormRow
            label="Category"
            value={draft.category}
            onPress={() => router.push("../expense/category")}
          />
        </Card>
      </ScrollView>

      {/* Save stays disabled until the amount and description are filled */}
      <ScreenFooter>
        <Button
          title="Save expense"
          disabled={!ready}
          isLoading={isSaving}
          onPress={handleSave}
        />
      </ScreenFooter>
    </View>
  );
}

// Static styles
const styles = StyleSheet.create({
  screen: { flex: 1 },
  amountBlock: { alignItems: "center", gap: 4 },
  amountRow: { flexDirection: "row", alignItems: "center" },
  amountInput: { minWidth: 120 },
  rowsCard: { paddingVertical: 0 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowValue: { flexDirection: "row", alignItems: "center", gap: 4 },
  stepButton: { alignItems: "center", justifyContent: "center" },
  dateText: { minWidth: 56, textAlign: "center" },
});
