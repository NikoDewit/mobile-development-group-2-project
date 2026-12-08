import { Ionicons } from "@expo/vector-icons";
import { Stack, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors } from "../../components/expenses/tempColors";
import { useExpenseDraft } from "../../lib/expenses/ExpenseDraftContext";
import { getGroup } from "../../lib/expenses/mockData";
import { formatCents, toCents } from "../../lib/expenses/split";

export default function PayerScreen() {
  const router = useRouter();
  const { draft, updateDraft } = useExpenseDraft();
  const group = getGroup(draft.groupId);
  // Held locally so Back leaves payer unchanged; Done saves choice.
  const [selectedId, setSelectedId] = useState(draft.payerId);

  return (
    <View style={styles.screen}>
      <Stack.Screen
        options={{
          title: `Who paid ${formatCents(toCents(draft.amountText))}?`,
        }}
      />
      <View style={styles.content}>
        <View style={styles.card}>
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
                  index > 0 && styles.rowDivider,
                  selected && styles.rowSelected,
                ]}
              >
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {member.name.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <Text style={styles.name}>{member.name}</Text>
                <Ionicons
                  name={selected ? "radio-button-on" : "radio-button-off"}
                  size={24}
                  color={selected ? colors.primary : colors.textMuted}
                />
              </Pressable>
            );
          })}
        </View>
        <Text style={styles.note}>
          One payer per expense. If two people paid, add it as two expenses.
        </Text>
      </View>

      <View style={styles.footer}>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            updateDraft({ payerId: selectedId });
            router.back();
          }}
          style={({ pressed }) => [
            styles.button,
            pressed && styles.buttonPressed,
          ]}
        >
          <Text style={styles.buttonText}>Done</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { flex: 1, padding: 20, gap: 12 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    overflow: "hidden",
  },
  row: {
    minHeight: 60,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
  },
  rowDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  rowSelected: { backgroundColor: colors.primaryTint },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: colors.onPrimary, fontWeight: "600" },
  name: { flex: 1, fontSize: 15, color: colors.text },
  note: { fontSize: 12, color: colors.textMuted },
  footer: { padding: 20 },
  button: {
    height: 52,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonPressed: { backgroundColor: colors.primaryPressed },
  buttonText: { fontSize: 15, fontWeight: "600", color: colors.onPrimary },
});
