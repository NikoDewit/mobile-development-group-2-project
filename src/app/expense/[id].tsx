/*
 * File: [id].tsx (expense)
 * Author: Niko
 *
 * The expense detail screen (Figma 2.7), opened by tapping a row in the expense history.
 * It takes the expense id from the URL (for example /expense/12).
 * Shows the category, description, amount, who paid and when, how it was split between members,
 * and what you owe or are owed for this expense. The person who added or paid it also gets
 * Edit (opens the Add expense form pre-filled) and Delete (asks first, then removes it and goes back).
 * It also shows loading, error and "no longer exists" states.
 * Colours, text styles and shared components come from theme.ts and components/.
 */

import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/Button";
import { Chip } from "@/components/Chip";
import { Banner } from "@/components/expenses/Banner";
import { ConfirmDeleteDialog } from "@/components/expenses/ConfirmDeleteDialog";
import { ScreenFooter } from "@/components/expenses/ScreenFooter";
import { useTheme } from "@/constants/theme";
import {
  formatShortDate,
  memberLabel,
  parseISODate,
} from "@/lib/expenses/draft";
import {
  canEditExpense,
  deleteDialogMessage,
  nameFor,
  positionCents,
  splitTypeLabel,
} from "@/lib/expenses/expenseView";
import { formatCents } from "@/lib/expenses/split";
import { useExpense } from "@/lib/expenses/useExpense";
import { useExpenseGroup } from "@/lib/expenses/useExpenseGroup";
import { useAuth } from "@/providers/AuthProvider";
import { deleteExpense } from "@/services/expenses";
import { Ionicons } from "@expo/vector-icons";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

// Screen
export default function ExpenseDetailScreen() {
  const router = useRouter();
  const { colors, typography, spacing, radius } = useTheme();
  // id from the URL, for example /expense/12
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const currentUserId = user?.id ?? "";
  const { expense, isLoading, error, reload } = useExpense(id);
  // The group comes from the expense, so it loads once the expense has
  const {
    group,
    isLoading: groupLoading,
    error: groupError,
  } = useExpenseGroup(expense?.groupId ?? "");

  const [showDelete, setShowDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Loading, error and not-found states
  if (isLoading || groupLoading) {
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

  if (!expense || !group) {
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
          This expense no longer exists
        </Text>
        <Button
          title="Back"
          variant="secondary"
          onPress={() => router.back()}
        />
      </View>
    );
  }

  // Everything below is for an expense that was found
  const payerName = nameFor(group.members, expense.payerId, currentUserId);
  const position = positionCents(expense, currentUserId);
  const canEdit = canEditExpense(expense, currentUserId);

  async function handleDelete() {
    if (!expense) return;
    setIsDeleting(true);
    try {
      await deleteExpense(expense.id);
      router.back(); // the history reloads and the expense is gone
    } catch {
      setShowDelete(false);
      setIsDeleting(false);
      setDeleteError("Couldn't delete the expense. Try again.");
    }
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Stack.Screen
        options={{
          title: "Expense",
          headerRight: canEdit
            ? () => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Edit expense"
                  hitSlop={12}
                  onPress={() =>
                    router.push({
                      pathname: "/expense/add",
                      params: { editId: expense.id },
                    })
                  }
                >
                  <Ionicons
                    name="create-outline"
                    size={24}
                    color={colors.text}
                  />
                </Pressable>
              )
            : undefined,
        }}
      />
      <ScrollView
        contentContainerStyle={{ padding: spacing.screen, gap: spacing.xl }}
      >
        {deleteError && <Banner tone="danger" message={deleteError} />}

        {/* Category, description, amount, who paid and when */}
        <View style={[styles.summary, { gap: spacing.sm }]}>
          <Chip label={expense.category} selected />
          <Text
            style={[typography.title, styles.centered, { color: colors.text }]}
          >
            {expense.description}
          </Text>
          <Text style={[typography.amount, { color: colors.text }]}>
            {formatCents(expense.amountCents)}
          </Text>
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            {payerName} paid · {formatShortDate(parseISODate(expense.date))} ·{" "}
            {group.name}
          </Text>
        </View>

        {/* How it was split */}
        <View style={{ gap: spacing.sm }}>
          <Text
            style={[
              typography.caption,
              styles.sectionLabel,
              { color: colors.textMuted },
            ]}
          >
            {`SPLIT · ${splitTypeLabel(expense.splitType).toUpperCase()}`}
          </Text>
          <View
            style={{
              backgroundColor: colors.surface,
              borderRadius: radius.card,
              paddingHorizontal: spacing.card,
            }}
          >
            {expense.splits.map((share, index) => {
              const memberIndex = group.members.findIndex(
                (m) => m.id === share.memberId,
              );
              const member = group.members[memberIndex];
              if (!member) return null;
              return (
                <View
                  key={share.memberId}
                  style={[
                    styles.row,
                    { gap: spacing.md },
                    index > 0 && {
                      borderTopWidth: StyleSheet.hairlineWidth,
                      borderTopColor: colors.border,
                    },
                  ]}
                >
                  <Avatar
                    name={member.name}
                    colorIndex={memberIndex}
                    size={36}
                  />
                  <Text
                    style={[
                      typography.body,
                      styles.name,
                      { color: colors.text },
                    ]}
                  >
                    {memberLabel(member, currentUserId)}
                    {member.id === expense.payerId ? " · paid" : ""}
                  </Text>
                  <Text
                    style={[
                      typography.body,
                      styles.tabular,
                      { color: colors.text },
                    ]}
                  >
                    {formatCents(share.cents)}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Your position on this expense */}
        {position < 0 && (
          <Banner
            tone="danger"
            message={`You owe ${payerName} ${formatCents(-position)} for this.`}
          />
        )}
        {position > 0 && (
          <Banner
            tone="success"
            message={`Others owe you ${formatCents(position)} for this.`}
          />
        )}

        <Text
          style={[
            typography.caption,
            styles.centered,
            { color: colors.textMuted },
          ]}
        >
          Added by {nameFor(group.members, expense.createdBy, currentUserId)}
        </Text>
      </ScrollView>

      {/* Only the person who added or paid it can change it */}
      {canEdit && (
        <ScreenFooter>
          <View style={[styles.buttons, { gap: spacing.md }]}>
            <Button
              title="Delete"
              variant="danger"
              onPress={() => setShowDelete(true)}
              style={styles.button}
            />
            <Button
              title="Edit"
              onPress={() =>
                router.push({
                  pathname: "/expense/add",
                  params: { editId: expense.id },
                })
              }
              style={styles.button}
            />
          </View>
        </ScreenFooter>
      )}

      <ConfirmDeleteDialog
        visible={showDelete}
        title={`Delete "${expense.description}"?`}
        message={deleteDialogMessage(
          expense,
          group.members,
          group.name,
          currentUserId,
        )}
        isDeleting={isDeleting}
        onCancel={() => setShowDelete(false)}
        onConfirm={handleDelete}
      />
    </View>
  );
}

// Static styles
const styles = StyleSheet.create({
  screen: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  summary: { alignItems: "center" },
  centered: { textAlign: "center" },
  sectionLabel: { fontWeight: "600" },
  row: { flexDirection: "row", alignItems: "center", minHeight: 60 },
  name: { flex: 1 },
  tabular: { fontVariant: ["tabular-nums"] },
  buttons: { flexDirection: "row" },
  button: { flex: 1 },
});
