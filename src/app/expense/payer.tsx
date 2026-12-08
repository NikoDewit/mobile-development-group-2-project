/*
 * File: payer.tsx (expense)
 * Author: Niko
 *
 * The "Who paid?" picker of the add expense flow (Figma 2.2): choose one member as the payer.
 * It takes no props: it reads the group and amount from the shared expense draft.
 * The choice is held on this screen, so Back leaves the payer unchanged and Done saves it.
 * Colours, text styles and shared components come from theme.ts and components/.
 */

import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/Button";
import { ScreenFooter } from "@/components/expenses/ScreenFooter";
import { useTheme } from "@/constants/theme";
import { memberLabel } from "@/lib/expenses/draft";
import { useExpenseDraft } from "@/lib/expenses/ExpenseDraftContext";
import { CURRENT_USER_ID, getGroup } from "@/lib/expenses/mockData";
import { formatCents, toCents } from "@/lib/expenses/split";
import { Ionicons } from "@expo/vector-icons";
import { Stack, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

// Screen
export default function PayerScreen() {
  const router = useRouter();
  const { colors, typography, spacing, radius, sizes } = useTheme();
  const { draft, updateDraft } = useExpenseDraft();
  const group = getGroup(draft.groupId);
  // Held locally so Back leaves the payer unchanged; Done saves the choice.
  const [selectedId, setSelectedId] = useState(draft.payerId);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Stack.Screen
        options={{
          title: `Who paid ${formatCents(toCents(draft.amountText))}?`,
        }}
      />
      <View
        style={[styles.content, { padding: spacing.screen, gap: spacing.md }]}
      >
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderRadius: radius.card },
          ]}
        >
          {group.members.map((member, index) => {
            const selected = member.id === selectedId;
            return (
              <Pressable
                key={member.id}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                onPress={() => setSelectedId(member.id)}
                style={[
                  styles.row,
                  { gap: spacing.md, paddingHorizontal: spacing.lg },
                  index > 0 && {
                    borderTopWidth: StyleSheet.hairlineWidth,
                    borderTopColor: colors.border,
                  },
                  selected && { backgroundColor: colors.primaryTint },
                ]}
              >
                <Avatar name={member.name} colorIndex={index} size={36} />
                <Text
                  style={[typography.body, styles.name, { color: colors.text }]}
                >
                  {memberLabel(member, CURRENT_USER_ID)}
                </Text>
                <Ionicons
                  name={selected ? "radio-button-on" : "radio-button-off"}
                  size={sizes.icon}
                  color={selected ? colors.primary : colors.textMuted}
                />
              </Pressable>
            );
          })}
        </View>
        <Text style={[typography.caption, { color: colors.textMuted }]}>
          One payer per expense. If two people paid, add it as two expenses.
        </Text>
      </View>

      <ScreenFooter>
        <Button
          title="Done"
          onPress={() => {
            updateDraft({ payerId: selectedId });
            router.back();
          }}
        />
      </ScreenFooter>
    </View>
  );
}

// Static styles
const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flex: 1 },
  card: { overflow: "hidden" },
  row: { minHeight: 60, flexDirection: "row", alignItems: "center" },
  name: { flex: 1 },
});
