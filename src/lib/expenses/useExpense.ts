/*
 * File: useExpense.ts
 * Author: Niko
 *
 * A hook that loads one expense for the detail screen.
 * Takes the expense id and returns { expense, isLoading, error, reload }.
 * expense is null when no expense has that id (for example it was just deleted).
 * It loads when the screen opens and again whenever the screen comes back into focus,
 * so changes made on the edit screen show straight away.
 */

import { getExpense } from "@/services/expenses";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import type { Expense } from "./draft";

// Hook
export function useExpense(id: string) {
  const [expense, setExpense] = useState<Expense | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setExpense(await getExpense(id));
      setError(null);
    } catch {
      setError(
        "Couldn't load this expense. Check your connection and try again.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  // Reload whenever this screen is focused
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return { expense, isLoading, error, reload: load };
}
