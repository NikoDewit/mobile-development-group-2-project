import { Stack } from "expo-router";
import { colors } from "../../components/expenses/tempColors";
import { createEmptyDraft } from "../../lib/expenses/draft";
import { ExpenseDraftProvider } from "../../lib/expenses/ExpenseDraftContext";
import { CURRENT_USER_ID, GROUPS } from "../../lib/expenses/mockData";

export default function ExpenseLayout() {
  return (
    <ExpenseDraftProvider
      initialDraft={createEmptyDraft(GROUPS[0].id, CURRENT_USER_ID)}
    >
      <Stack
        screenOptions={{
          headerShadowVisible: false,
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="add" options={{ title: "Add expense" }} />
        <Stack.Screen name="payer" options={{ title: "Who paid?" }} />
        <Stack.Screen name="category" options={{ title: "Category" }} />
        <Stack.Screen name="split" options={{ title: "Split" }} />
      </Stack>
    </ExpenseDraftProvider>
  );
}
