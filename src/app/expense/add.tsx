import { Ionicons } from "@expo/vector-icons";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { colors } from "../../components/expenses/tempColors";
import {
  addDays,
  buildExpensePayload,
  formatShortDate,
  isDraftReady,
  sanitizeAmountInput,
} from "../../lib/expenses/draft";
import { useExpenseDraft } from "../../lib/expenses/ExpenseDraftContext";
import { CURRENT_USER_ID, GROUPS, getGroup } from "../../lib/expenses/mockData";
import { toCents } from "../../lib/expenses/split";

type RowProps = {
  label: string;
  value: string;
  onPress?: () => void;
  disabled?: boolean;
};

function FormRow({ label, value, onPress, disabled }: RowProps) {
  return (
    <Pressable
      accessibilityRole={onPress ? "button" : "text"}
      accessibilityLabel={`${label}: ${value}`}
      disabled={!onPress || disabled}
      onPress={onPress}
      style={styles.row}
    >
      <Text style={styles.rowLabel}>{label}</Text>
      <View style={styles.rowValueWrap}>
        <Text style={[styles.rowValue, disabled && styles.rowValueDisabled]}>
          {value}
        </Text>
        {onPress && (
          <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
        )}
      </View>
    </Pressable>
  );
}

// Moves the date one day at a time (works the same on Android and iOS).
function DateRow({
  date,
  onChange,
}: {
  date: Date;
  onChange: (date: Date) => void;
}) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>Date</Text>
      <View style={styles.rowValueWrap}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Previous day"
          onPress={() => onChange(addDays(date, -1))}
          style={styles.stepButton}
        >
          <Ionicons name="chevron-back" size={20} color={colors.text} />
        </Pressable>
        <Text style={[styles.rowValue, styles.dateText]}>
          {formatShortDate(date)}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Next day"
          onPress={() => onChange(addDays(date, 1))}
          style={styles.stepButton}
        >
          <Ionicons name="chevron-forward" size={20} color={colors.text} />
        </Pressable>
      </View>
    </View>
  );
}

export default function AddExpenseScreen() {
  const router = useRouter();
  // Opened from a group screen: /expense/add?groupId=banff
  const { groupId } = useLocalSearchParams<{ groupId?: string }>();
  const { draft, updateDraft } = useExpenseDraft();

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

  function handleSave() {
    const payload = buildExpensePayload(
      draft,
      group.members.map((m) => m.id),
    );
    if (!payload) return;
    // Step 5: await addExpense(payload) and go to the "Expense added" screen.
    console.log("Expense ready to save:", payload);
    router.back();
  }

  return (
    <View style={styles.screen}>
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
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.amountBlock}>
          <Text style={styles.caption}>Amount (CAD)</Text>
          <View style={styles.amountRow}>
            <Text style={styles.amountPrefix}>$</Text>
            <TextInput
              accessibilityLabel="Amount in Canadian dollars"
              keyboardType="decimal-pad"
              placeholder="0.00"
              placeholderTextColor={colors.textMuted}
              value={draft.amountText}
              onChangeText={(text) =>
                updateDraft({ amountText: sanitizeAmountInput(text) })
              }
              style={styles.amountInput}
            />
          </View>
        </View>

        <View>
          <Text style={styles.label}>Description</Text>
          <TextInput
            accessibilityLabel="Description"
            placeholder="What was it for?"
            placeholderTextColor={colors.textMuted}
            value={draft.description}
            onChangeText={(description) => updateDraft({ description })}
            style={styles.input}
          />
        </View>

        <View style={styles.card}>
          <FormRow label="Group" value={group.name} />
          <FormRow
            label="Paid by"
            value={payer.name}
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
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !ready }}
          disabled={!ready}
          onPress={handleSave}
          style={({ pressed }) => [
            styles.button,
            !ready && styles.buttonDisabled,
            pressed && ready && styles.buttonPressed,
          ]}
        >
          <Text
            style={[styles.buttonText, !ready && styles.buttonTextDisabled]}
          >
            Save expense
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, gap: 20 },
  caption: { fontSize: 12, color: colors.textMuted },
  label: { fontSize: 13, color: colors.textMuted, marginBottom: 8 },
  amountBlock: { alignItems: "center", gap: 4 },
  amountRow: { flexDirection: "row", alignItems: "center" },
  amountPrefix: { fontSize: 34, fontWeight: "700", color: colors.text },
  amountInput: {
    minWidth: 120,
    fontSize: 34,
    fontWeight: "700",
    color: colors.text,
    fontVariant: ["tabular-nums"],
  },
  input: {
    minHeight: 52,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    fontSize: 15,
    color: colors.text,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    paddingHorizontal: 16,
  },
  row: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  rowLabel: { fontSize: 15, color: colors.textMuted },
  rowValueWrap: { flexDirection: "row", alignItems: "center", gap: 4 },
  rowValue: { fontSize: 15, color: colors.text },
  rowValueDisabled: { color: colors.textMuted },
  stepButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  dateText: { minWidth: 56, textAlign: "center" },
  footer: { padding: 20 },
  button: {
    height: 52,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonPressed: { backgroundColor: colors.primaryPressed },
  buttonDisabled: { backgroundColor: colors.surfaceAlt },
  buttonText: { fontSize: 15, fontWeight: "600", color: colors.onPrimary },
  buttonTextDisabled: { color: colors.textMuted },
});
