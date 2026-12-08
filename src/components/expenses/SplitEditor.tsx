import { useMemo, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import type {
  Member,
  SplitMode,
  SplitSelection,
} from "../../lib/expenses/draft";
import {
  formatCents,
  splitByAmounts,
  splitByPercent,
  splitEqual,
  toCents,
} from "../../lib/expenses/split";
import { colors } from "./tempColors";

type Props = {
  totalCents: number;
  members: Member[];
  payerId: string;
  /** The split chosen earlier, so reopening the screen shows what the user set. */
  initial?: SplitSelection;
  onDone: (selection: SplitSelection) => void;
};

const MODES: { key: SplitMode; label: string }[] = [
  { key: "equal", label: "Equal" },
  { key: "amounts", label: "Amounts" },
  { key: "percent", label: "Percent" },
];

function initials(name: string): string {
  return name.trim().charAt(0).toUpperCase();
}

export function SplitEditor({
  totalCents,
  members,
  payerId,
  initial,
  onDone,
}: Props) {
  const [mode, setMode] = useState<SplitMode>(initial?.mode ?? "equal");
  const [amountText, setAmountText] = useState<Record<string, string>>(() =>
    initial?.mode === "amounts"
      ? Object.fromEntries(
          initial.shares.map((s) => [s.memberId, (s.cents / 100).toFixed(2)]),
        )
      : {},
  );
  const [percentText, setPercentText] = useState<Record<string, string>>(
    initial?.percentText ?? {},
  );
  const [focusedId, setFocusedId] = useState<string | null>(null);

  const ids = useMemo(() => members.map((m) => m.id), [members]);

  const percentTotal = ids.reduce(
    (sum, id) => sum + (parseFloat(percentText[id] ?? "") || 0),
    0,
  );

  const result = useMemo(() => {
    if (mode === "equal") {
      return splitEqual(totalCents, ids, payerId);
    }
    if (mode === "amounts") {
      const amounts = Object.fromEntries(
        ids.map((id) => [id, toCents(amountText[id] ?? "")]),
      );
      return splitByAmounts(totalCents, amounts);
    }
    const percents = Object.fromEntries(
      ids.map((id) => [id, parseFloat(percentText[id] ?? "") || 0]),
    );
    return splitByPercent(totalCents, percents, payerId);
  }, [mode, totalCents, ids, payerId, amountText, percentText]);

  // Switching to Amounts starts from the equal split so the user only adjusts.
  function selectMode(next: SplitMode) {
    if (next === "amounts" && Object.keys(amountText).length === 0) {
      const equal = splitEqual(totalCents, ids, payerId);
      setAmountText(
        Object.fromEntries(
          equal.shares.map((s) => [s.memberId, (s.cents / 100).toFixed(2)]),
        ),
      );
    }
    setMode(next);
  }

  const shareFor = (id: string) =>
    result.shares.find((s) => s.memberId === id)?.cents ?? 0;

  // Progress bar and banner text depend on the mode.
  const ratio =
    mode === "percent"
      ? percentTotal / 100
      : totalCents > 0
        ? result.assignedCents / totalCents
        : 0;
  const barColor = result.isValid ? colors.success : colors.danger;

  let bannerText = "";
  if (result.isValid) {
    bannerText = `Adds up to ${formatCents(totalCents)}`;
  } else if (mode === "percent") {
    const diff = 100 - percentTotal;
    bannerText = `Percentages must add up to 100% (${Math.abs(diff).toFixed(2)}% ${diff > 0 ? "remaining" : "over"})`;
  } else {
    const diff = result.remainingCents;
    bannerText = `Shares must add up to ${formatCents(totalCents)} (${formatCents(Math.abs(diff))} ${diff > 0 ? "remaining" : "over"})`;
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {/* Segmented control */}
        <View style={styles.segmented}>
          {MODES.map(({ key, label }) => {
            const active = mode === key;
            return (
              <Pressable
                key={key}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => selectMode(key)}
                style={[styles.segment, active && styles.segmentActive]}
              >
                <Text
                  style={[
                    styles.segmentText,
                    active && styles.segmentTextActive,
                  ]}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Member rows */}
        <View style={styles.card}>
          {members.map((member, index) => (
            <View
              key={member.id}
              style={[styles.row, index > 0 && styles.rowDivider]}
            >
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{initials(member.name)}</Text>
              </View>
              <View style={styles.nameBlock}>
                <Text style={styles.name}>
                  {member.name}
                  {member.id === payerId ? " (paid)" : ""}
                </Text>
                {mode === "percent" && (
                  <Text style={styles.caption}>
                    {formatCents(shareFor(member.id))}
                  </Text>
                )}
              </View>

              {mode === "equal" && (
                <Text style={styles.amount}>
                  {formatCents(shareFor(member.id))}
                </Text>
              )}

              {mode === "amounts" && (
                <View style={styles.inputWrap}>
                  <Text style={styles.inputAffix}>$</Text>
                  <TextInput
                    accessibilityLabel={`${member.name}'s share in dollars`}
                    keyboardType="decimal-pad"
                    value={amountText[member.id] ?? ""}
                    onChangeText={(text) =>
                      setAmountText((prev) => ({ ...prev, [member.id]: text }))
                    }
                    onFocus={() => setFocusedId(member.id)}
                    onBlur={() => setFocusedId(null)}
                    style={[
                      styles.input,
                      focusedId === member.id && styles.inputFocused,
                    ]}
                  />
                </View>
              )}

              {mode === "percent" && (
                <View style={styles.inputWrap}>
                  <TextInput
                    accessibilityLabel={`${member.name}'s share in percent`}
                    keyboardType="decimal-pad"
                    placeholder="0"
                    placeholderTextColor={colors.textMuted}
                    value={percentText[member.id] ?? ""}
                    onChangeText={(text) =>
                      setPercentText((prev) => ({ ...prev, [member.id]: text }))
                    }
                    onFocus={() => setFocusedId(member.id)}
                    onBlur={() => setFocusedId(null)}
                    style={[
                      styles.input,
                      focusedId === member.id && styles.inputFocused,
                    ]}
                  />
                  <Text style={styles.inputAffix}>%</Text>
                </View>
              )}
            </View>
          ))}
        </View>

        {mode === "equal" ? (
          <Text style={styles.note}>
            Equal splits round to the cent. Any leftover cent goes to the payer
            so the total always matches.
          </Text>
        ) : (
          <>
            {/* Assigned bar */}
            <View style={styles.assignedRow}>
              <Text style={styles.caption}>Assigned</Text>
              <Text style={styles.caption}>
                {mode === "percent"
                  ? `${percentTotal.toFixed(2)}% of 100%`
                  : `${formatCents(result.assignedCents)} of ${formatCents(totalCents)}`}
              </Text>
            </View>
            <View style={styles.track}>
              <View
                style={[
                  styles.fill,
                  {
                    width: `${Math.min(Math.max(ratio, 0), 1) * 100}%`,
                    backgroundColor: barColor,
                  },
                ]}
              />
            </View>
            <View
              accessibilityLiveRegion="polite"
              style={[
                styles.banner,
                {
                  backgroundColor: result.isValid
                    ? colors.successTint
                    : colors.dangerTint,
                },
              ]}
            >
              <Text style={[styles.bannerText, { color: barColor }]}>
                {bannerText}
              </Text>
            </View>
          </>
        )}
      </ScrollView>

      {/* Done: disabled until the shares add up (ADR-005) */}
      <View style={styles.footer}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !result.isValid }}
          disabled={!result.isValid}
          onPress={() => onDone({ mode, shares: result.shares, percentText })}
          style={({ pressed }) => [
            styles.button,
            !result.isValid && styles.buttonDisabled,
            pressed && result.isValid && styles.buttonPressed,
          ]}
        >
          <Text
            style={[
              styles.buttonText,
              !result.isValid && styles.buttonTextDisabled,
            ]}
          >
            Done
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, gap: 16 },
  segmented: {
    flexDirection: "row",
    backgroundColor: colors.surfaceAlt,
    borderRadius: 12,
    padding: 4,
  },
  segment: {
    flex: 1,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
  },
  segmentActive: { backgroundColor: colors.surface },
  segmentText: { fontSize: 15, color: colors.textMuted },
  segmentTextActive: { color: colors.text, fontWeight: "600" },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    paddingHorizontal: 16,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 64,
    gap: 12,
  },
  rowDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: colors.onPrimary, fontWeight: "600" },
  nameBlock: { flex: 1 },
  name: { fontSize: 15, color: colors.text },
  caption: { fontSize: 12, color: colors.textMuted },
  amount: { fontSize: 15, color: colors.text, fontVariant: ["tabular-nums"] },
  inputWrap: { flexDirection: "row", alignItems: "center", gap: 4 },
  inputAffix: { fontSize: 15, color: colors.textMuted },
  input: {
    minWidth: 84,
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "transparent",
    backgroundColor: colors.surfaceAlt,
    fontSize: 15,
    color: colors.text,
    textAlign: "right",
  },
  inputFocused: { borderColor: colors.primary },
  note: { fontSize: 12, color: colors.textMuted },
  assignedRow: { flexDirection: "row", justifyContent: "space-between" },
  track: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.border,
    overflow: "hidden",
    marginTop: -8,
  },
  fill: { height: 6, borderRadius: 3 },
  banner: { borderRadius: 12, padding: 12 },
  bannerText: { fontSize: 13 },
  footer: { padding: 20, backgroundColor: colors.background },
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
