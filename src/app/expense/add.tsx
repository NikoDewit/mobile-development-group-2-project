/*
 * File: add.tsx (expense)
 * Author: Niko
 * Date: 2026-12-08
 *
 * The Add expense form (Figma 2.1), opened as a modal from the group screen or Home.
 * It takes an optional groupId in the URL (for example /expense/add?groupId=3) to choose the group;
 * without one it uses the user's most recent group.
 * With editId in the URL (for example /expense/add?editId=seed-1) it becomes the edit form: the
 * fields are filled from that expense, the button reads "Save changes", and a red "Delete expense"
 * link appears under it (it asks first). Only the person who added or paid an expense can edit it.
 * It edits the shared expense draft: amount, description, payer, split, date and category.
 * Save expense stays disabled until the amount and description are filled. Paid by, Split and
 * Category open their own screens; the date moves one day at a time with arrows.
 * On save it builds the record with buildExpensePayload and hands it to services/expenses.ts
 * (a new expense, or an update when editing).
 * Colours, text styles and shared components come from theme.ts and components/.
 */

import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Banner } from "@/components/expenses/Banner";
import { ConfirmDeleteDialog } from "@/components/expenses/ConfirmDeleteDialog";
import { ScreenFooter } from "@/components/expenses/ScreenFooter";
import { TextField } from "@/components/TextField";
import { useTheme } from "@/constants/theme";
import type { Expense } from "@/lib/expenses/draft";
import {
  addDays,
  buildExpensePayload,
  draftFromExpense,
  formatShortDate,
  isDraftReady,
  memberLabel,
  sanitizeAmountInput,
} from "@/lib/expenses/draft";
import { useExpenseDraft } from "@/lib/expenses/ExpenseDraftContext";
import {
  canEditExpense,
  deleteDialogMessage,
} from "@/lib/expenses/expenseView";
import { toCents } from "@/lib/expenses/split";
import {
  createExpense,
  deleteExpense,
  getExpense,
  updateExpense,
} from "@/services/expenses";
import { getMyGroups } from "@/services/groups";
import { Ionicons } from "@expo/vector-icons";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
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
  const { colors, typography, spacing, sizes } = useTheme();
  // /expense/add?groupId=3 chooses the group; /expense/add?editId=seed-1 edits that expense
  const { groupId, editId } = useLocalSearchParams<{
    groupId?: string;
    editId?: string;
  }>();
  const { draft, updateDraft, group, groupLoading, groupError, currentUserId } =
    useExpenseDraft();
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Edit mode: the expense being edited, and whether it is still loading or cannot be edited
  const [editExpense, setEditExpense] = useState<Expense | null>(null);
  const [isLoadingEdit, setIsLoadingEdit] = useState(Boolean(editId));
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showDelete, setShowDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const isEditing = Boolean(editId);

  // Pick the group when the form opens: the one in the URL, or else the most recent one
  useEffect(() => {
    if (editId || draft.groupId) return;
    let cancelled = false;

    async function pickGroup() {
      if (groupId) {
        updateDraft({ groupId, payerId: currentUserId });
        return;
      }
      const result = await getMyGroups();
      if (cancelled) return;
      const first = result.data?.[0];
      if (first) {
        updateDraft({ groupId: String(first.id), payerId: currentUserId });
      } else {
        setLoadError("You're not in a group yet. Create or join one first.");
      }
    }

    void pickGroup();
    return () => {
      cancelled = true;
    };
  }, [editId, groupId, draft.groupId, currentUserId, updateDraft]);

  // Edit mode: load the expense and fill the draft with it
  useEffect(() => {
    if (!editId) return;
    let cancelled = false;

    async function loadExpense(id: string) {
      try {
        const expense = await getExpense(id);
        if (cancelled) return;
        if (!expense) {
          setLoadError("This expense no longer exists.");
        } else if (!canEditExpense(expense, currentUserId)) {
          setLoadError(
            "Only the person who added or paid this expense can change it.",
          );
        } else {
          setEditExpense(expense);
          updateDraft(draftFromExpense(expense));
        }
      } catch {
        if (!cancelled) {
          setLoadError(
            "Couldn't load this expense. Check your connection and try again.",
          );
        }
      } finally {
        if (!cancelled) setIsLoadingEdit(false);
      }
    }

    void loadExpense(editId);
    return () => {
      cancelled = true;
    };
  }, [editId, updateDraft, currentUserId]);

  const members = group?.members ?? [];
  const payer = members.find((m) => m.id === draft.payerId) ?? members[0];
  const hasAmount = toCents(draft.amountText) > 0;
  const ready = isDraftReady(draft);
  const splitLabel = `${draft.split && draft.split.mode !== "equal" ? "Custom" : "Equal"} · ${members.length} people`;
  const title = isEditing ? "Edit expense" : "Add expense";

  async function handleSave() {
    const payload = buildExpensePayload(
      draft,
      members.map((m) => m.id),
    );
    if (!payload) return;

    setIsSaving(true);
    setSaveError(null);
    try {
      if (editId) {
        // Back to the detail screen, which reloads and shows the changes
        await updateExpense(editId, payload);
        router.back();
      } else {
        // A new expense goes to the "Expense added" screen (2.5)
        const created = await createExpense(payload);
        router.replace({
          pathname: "/expense/added",
          params: { id: created.id },
        });
      }
    } catch {
      setSaveError(
        "Couldn't save the expense. Check your connection and try again.",
      );
      setIsSaving(false);
    }
  }

  async function handleDelete() {
    if (!editId) return;
    setIsDeleting(true);
    try {
      await deleteExpense(editId);
      router.dismiss(2); // closes this form and the detail screen, back to the history
    } catch {
      setShowDelete(false);
      setIsDeleting(false);
      setSaveError("Couldn't delete the expense. Try again.");
    }
  }

  // Waiting for the expense or the group, or one of them could not be loaded
  const blockedMessage = loadError ?? groupError;
  if (isLoadingEdit || groupLoading || !group || blockedMessage) {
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
        <Stack.Screen options={{ title }} />
        {blockedMessage ? (
          <>
            <Banner tone="danger" message={blockedMessage} />
            <Button
              title="Back"
              variant="secondary"
              onPress={() => router.back()}
            />
          </>
        ) : (
          <ActivityIndicator color={colors.primary} />
        )}
      </View>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Stack.Screen
        options={{
          title,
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
            value={memberLabel(payer, currentUserId)}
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
          title={isEditing ? "Save changes" : "Save expense"}
          disabled={!ready}
          isLoading={isSaving}
          onPress={handleSave}
        />
        {isEditing && (
          <Pressable
            accessibilityRole="button"
            onPress={() => setShowDelete(true)}
            style={[styles.deleteLink, { minHeight: sizes.minTouchTarget }]}
          >
            <Text style={[typography.heading, { color: colors.danger }]}>
              Delete expense
            </Text>
          </Pressable>
        )}
      </ScreenFooter>

      {editExpense && (
        <ConfirmDeleteDialog
          visible={showDelete}
          title={`Delete "${editExpense.description}"?`}
          message={deleteDialogMessage(
            editExpense,
            group.members,
            group.name,
            currentUserId,
          )}
          isDeleting={isDeleting}
          onCancel={() => setShowDelete(false)}
          onConfirm={handleDelete}
        />
      )}
    </View>
  );
}

// Static styles
const styles = StyleSheet.create({
  screen: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  deleteLink: { alignItems: "center", justifyContent: "center", marginTop: 8 },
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
