/*
 * File: category.tsx (expense)
 * Author: Niko
 *
 * The category picker of the add expense flow: a list where tapping a row picks it and goes back.
 * It takes no props: it reads and writes the category on the shared expense draft.
 * Colours and text styles come from theme.ts.
 */

import { useTheme } from "@/constants/theme";
import { useExpenseDraft } from "@/lib/expenses/ExpenseDraftContext";
import { CATEGORIES } from "@/lib/expenses/mockData";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

// Screen
export default function CategoryScreen() {
  const router = useRouter();
  const { colors, typography, spacing, radius, sizes } = useTheme();
  const { draft, updateDraft } = useExpenseDraft();

  return (
    <View
      style={[
        styles.screen,
        { backgroundColor: colors.background, padding: spacing.screen },
      ]}
    >
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderRadius: radius.card },
        ]}
      >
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
                { minHeight: sizes.inputHeight, paddingHorizontal: spacing.lg },
                index > 0 && {
                  borderTopWidth: StyleSheet.hairlineWidth,
                  borderTopColor: colors.border,
                },
                selected && { backgroundColor: colors.primaryTint },
              ]}
            >
              <Text style={[typography.body, { color: colors.text }]}>
                {category}
              </Text>
              {selected && (
                <Ionicons
                  name="checkmark"
                  size={sizes.icon}
                  color={colors.primary}
                />
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

// Static styles
const styles = StyleSheet.create({
  screen: { flex: 1 },
  card: { overflow: "hidden" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
});
