/*
 * File: _layout.tsx (expense)
 * Author: Niko
 *
 * The stack for the whole expense flow: add expense, payer, category, split and expense detail.
 * It takes no props. It wraps the screens in ExpenseDraftProvider so they all share the one
 * unsaved expense, and a fresh draft starts every time the flow opens.
 * Header and background colours come from theme.ts.
 */

import { renderHeaderBack } from "@/components/BackButton";
import { useTheme } from "@/constants/theme";
import { createEmptyDraft } from "@/lib/expenses/draft";
import { ExpenseDraftProvider } from "@/lib/expenses/ExpenseDraftContext";
import { useAuth } from "@/providers/AuthProvider";
import { Stack } from "expo-router";

// Expense stack
export default function ExpenseLayout() {
  const { colors } = useTheme();
  // The login guard in the root layout means there is always a user here
  const { user } = useAuth();
  const currentUserId = user?.id ?? "";

  return (
    <ExpenseDraftProvider
      initialDraft={createEmptyDraft("", currentUserId)}
      currentUserId={currentUserId}
    >
      <Stack
        screenOptions={{
          headerShadowVisible: false,
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          // shared back arrow; add.tsx still swaps in its own close X
          headerLeft: renderHeaderBack,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="add" options={{ title: "Add expense" }} />
        <Stack.Screen name="payer" options={{ title: "Who paid?" }} />
        <Stack.Screen name="category" options={{ title: "Category" }} />
        <Stack.Screen name="split" options={{ title: "Split" }} />
        <Stack.Screen name="[id]" options={{ title: "Expense" }} />
        <Stack.Screen name="added" options={{ title: "Expense added" }} />
      </Stack>
    </ExpenseDraftProvider>
  );
}
