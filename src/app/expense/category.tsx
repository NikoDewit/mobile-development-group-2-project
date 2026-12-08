import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors } from "../../components/expenses/tempColors";
import { useExpenseDraft } from "../../lib/expenses/ExpenseDraftContext";
import { CATEGORIES } from "../../lib/expenses/mockData";

export default function CategoryScreen() {
  const router = useRouter();
  const { draft, updateDraft } = useExpenseDraft();

  return (
    <View style={styles.screen}>
      <View style={styles.card}>
        {CATEGORIES.map((category, index) => {
          const selected = category === draft.category;
          return (
            <Pressable
              key={category}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => {
                updateDraft({ category });
                router.back();
              }}
              style={[
                styles.row,
                index > 0 && styles.rowDivider,
                selected && styles.rowSelected,
              ]}
            >
              <Text style={styles.name}>{category}</Text>
              {selected && (
                <Ionicons name="checkmark" size={22} color={colors.primary} />
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background, padding: 20 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    overflow: "hidden",
  },
  row: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
  },
  rowDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  rowSelected: { backgroundColor: colors.primaryTint },
  name: { fontSize: 15, color: colors.text },
});
