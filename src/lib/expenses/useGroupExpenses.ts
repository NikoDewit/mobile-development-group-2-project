/*
 * File: useGroupExpenses.ts
 * Author: Niko
 *
 * A hook that loads one group's expenses for a screen.
 * Takes the group id and returns { expenses, isLoading, error, reload }.
 * It loads when the screen first opens and again every time the screen comes back into focus,
 * so an expense added, edited or deleted on another screen shows up straight away.
 * It works the same whether services/expenses.ts is in memory or talking to Supabase.
 */

import { listExpenses } from "@/services/expenses";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import type { Expense } from "./draft";

// Hook
export function useGroupExpenses(groupId: string) {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setExpenses(await listExpenses(groupId));
      setError(null);
    } catch {
      setError("Couldn't load expenses. Check your connection and try again.");
    } finally {
      setIsLoading(false);
    }
  }, [groupId]);

  // Reload whenever this screen is focused
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return { expenses, isLoading, error, reload: load };
}
