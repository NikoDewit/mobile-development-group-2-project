/*
 * File: SplitEditor.tsx
 * Author: Niko
 *
 * The split screen body (Figma 2.3 and 2.4): choose how an expense is shared between members.
 * Props: totalCents (the expense total), members, payerId (gets any leftover cent), initial
 * (the split chosen earlier, so reopening shows it), currentUserId (adds "(you)" to that member's
 * name) and onDone (called with the chosen split once the shares add up).
 * It has three modes: Equal, Amounts and Percent. The maths lives in lib/expenses/split.ts;
 * this file only handles typing, the assigned bar and the banner. Done stays disabled until
 * the shares add up to the total (ADR-005).
 * Colours, text styles and spacing come from useTheme().
 */

import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/Button";
import { Banner } from "@/components/expenses/Banner";
import { ScreenFooter } from "@/components/expenses/ScreenFooter";
import { ProgressBar } from "@/components/ProgressBar";
import { useTheme } from "@/constants/theme";
import {
  memberLabel,
  type Member,
  type SplitMode,
  type SplitSelection,
} from "@/lib/expenses/draft";
import {
  formatCents,
  splitByAmounts,
  splitByPercent,
  splitEqual,
  toCents,
} from "@/lib/expenses/split";
import { useMemo, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

// Types
type Props = {
  totalCents: number;
  members: Member[];
  payerId: string;
  currentUserId: string;
  /** The split chosen earlier, so reopening the screen shows what the user set. */
  initial?: SplitSelection;
  onDone: (selection: SplitSelection) => void;
};

const MODES: { key: SplitMode; label: string }[] = [
  { key: "equal", label: "Equal" },
  { key: "amounts", label: "Amounts" },
  { key: "percent", label: "Percent" },
];

// Component
export function SplitEditor({
  totalCents,
  members,
  payerId,
  currentUserId,
  initial,
  onDone,
}: Props) {
  const { colors, typography, spacing, radius, sizes } = useTheme();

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

  // The split for the current mode (shares, how much is assigned, and whether it is valid)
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

  // Bar and banner text depend on the mode
  const assignedPercent =
    mode === "percent"
      ? percentTotal
      : totalCents > 0
        ? (result.assignedCents / totalCents) * 100
        : 0;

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

  // Shared look for the amount and percent boxes
  const inputStyle = (id: string) => [
    typography.body,
    styles.input,
    {
      minHeight: sizes.minTouchTarget,
      paddingHorizontal: spacing.md,
      borderRadius: radius.input,
      backgroundColor: colors.surfaceAlt,
      borderColor: focusedId === id ? colors.primary : "transparent",
      color: colors.text,
    },
  ];

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={{ padding: spacing.screen, gap: spacing.lg }}
        keyboardShouldPersistTaps="handled"
      >
        {/* Segmented control */}
        <View
          style={[
            styles.segmented,
            {
              backgroundColor: colors.surfaceAlt,
              borderRadius: radius.input,
              padding: spacing.xs,
            },
          ]}
        >
          {MODES.map(({ key, label }) => {
            const active = mode === key;
            return (
              <Pressable
                key={key}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => selectMode(key)}
                style={[
                  styles.segment,
                  {
                    minHeight: sizes.minTouchTarget,
                    borderRadius: radius.input - spacing.xs,
                  },
                  active && { backgroundColor: colors.surface },
                ]}
              >
                <Text
                  style={[
                    typography.label,
                    { color: active ? colors.text : colors.textMuted },
                  ]}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Member rows */}
        <View
          style={{
            backgroundColor: colors.surface,
            borderRadius: radius.card,
            paddingHorizontal: spacing.card,
          }}
        >
          {members.map((member, index) => (
            <View
              key={member.id}
              style={[
                styles.row,
                { gap: spacing.md },
                index > 0 && {
                  borderTopWidth: StyleSheet.hairlineWidth,
                  borderTopColor: colors.border,
                },
              ]}
            >
              <Avatar name={member.name} colorIndex={index} size={36} />
              <View style={styles.nameBlock}>
                <Text style={[typography.body, { color: colors.text }]}>
                  {memberLabel(member, currentUserId)}
                  {member.id === payerId ? " · paid" : ""}
                </Text>
                {mode === "percent" && (
                  <Text
                    style={[typography.caption, { color: colors.textMuted }]}
                  >
                    {formatCents(shareFor(member.id))}
                  </Text>
                )}
              </View>

              {mode === "equal" && (
                <Text
                  style={[
                    typography.body,
                    styles.tabular,
                    { color: colors.text },
                  ]}
                >
                  {formatCents(shareFor(member.id))}
                </Text>
              )}

              {mode === "amounts" && (
                <View style={styles.inputWrap}>
                  <Text style={[typography.body, { color: colors.textMuted }]}>
                    $
                  </Text>
                  <TextInput
                    accessibilityLabel={`${member.name}'s share in dollars`}
                    keyboardType="decimal-pad"
                    value={amountText[member.id] ?? ""}
                    onChangeText={(text) =>
                      setAmountText((prev) => ({ ...prev, [member.id]: text }))
                    }
                    onFocus={() => setFocusedId(member.id)}
                    onBlur={() => setFocusedId(null)}
                    style={inputStyle(member.id)}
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
                      setPercentText((prev) => ({
                        ...prev,
                        [member.id]: text,
                      }))
                    }
                    onFocus={() => setFocusedId(member.id)}
                    onBlur={() => setFocusedId(null)}
                    style={inputStyle(member.id)}
                  />
                  <Text style={[typography.body, { color: colors.textMuted }]}>
                    %
                  </Text>
                </View>
              )}
            </View>
          ))}
        </View>

        {mode === "equal" ? (
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            Equal splits round to the cent. Any leftover cent goes to the payer
            so the total always matches.
          </Text>
        ) : (
          <>
            {/* Assigned bar: green when the shares add up, red otherwise */}
            <View style={{ gap: spacing.sm }}>
              <View style={styles.assignedRow}>
                <Text style={[typography.caption, { color: colors.textMuted }]}>
                  Assigned
                </Text>
                <Text style={[typography.caption, { color: colors.textMuted }]}>
                  {mode === "percent"
                    ? `${percentTotal.toFixed(2)}% of 100%`
                    : `${formatCents(result.assignedCents)} of ${formatCents(totalCents)}`}
                </Text>
              </View>
              <ProgressBar
                percent={assignedPercent}
                tone={result.isValid ? "success" : "danger"}
                height={6}
              />
            </View>
            <Banner
              tone={result.isValid ? "success" : "danger"}
              message={bannerText}
            />
          </>
        )}
      </ScrollView>

      {/* Done: disabled until the shares add up (ADR-005) */}
      <ScreenFooter>
        <Button
          title="Done"
          disabled={!result.isValid}
          onPress={() => onDone({ mode, shares: result.shares, percentText })}
        />
      </ScreenFooter>
    </View>
  );
}

// Static styles
const styles = StyleSheet.create({
  screen: { flex: 1 },
  segmented: { flexDirection: "row" },
  segment: { flex: 1, alignItems: "center", justifyContent: "center" },
  row: { flexDirection: "row", alignItems: "center", minHeight: 64 },
  nameBlock: { flex: 1 },
  tabular: { fontVariant: ["tabular-nums"] },
  inputWrap: { flexDirection: "row", alignItems: "center", gap: 4 },
  input: { minWidth: 84, borderWidth: 1, textAlign: "right" },
  assignedRow: { flexDirection: "row", justifyContent: "space-between" },
});
