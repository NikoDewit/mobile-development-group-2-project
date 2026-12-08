/*
 * Author: Douglas Dickens
 * Date: 2026-12-08
 *
 * Placeholder for expense detail (screen 2.6), opened from expense history
 * It takes the id from the URL, for example /expense/42
 * shows the id read with useLocalSearchParams, which proves it is passed through.
 *
 * Lets expense detail be tested before the real screen exists.
 * Niko will replace it with the real screen.
 */

import PlaceholderScreen from "@/components/Placeholder";
import { useLocalSearchParams } from "expo-router";

// Screen
export default function ExpenseDetailScreen() {
  // id from the URL
  const { id } = useLocalSearchParams<{ id: string }>();

  return <PlaceholderScreen title="Expense" note={`Screen 2.6, id: ${id}`} />;
}
