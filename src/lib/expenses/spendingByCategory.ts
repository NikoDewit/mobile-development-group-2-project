/*
 * File: spendingByCategory.ts
 * Author: Niko
 *
 * Pure maths for the spending chart, with no screens or database calls.
 * spendingByCategory takes a list of expenses and returns one entry per category with the
 * total in cents and its whole-number percent of all spending, largest first.
 * Categories with the same total are ordered by name so the chart never jumps around.
 */

import type { Expense } from "./draft";

// Types
export type CategoryTotal = {
  category: string;
  cents: number;
  percent: number;
};

// Totals per category
export function spendingByCategory(expenses: Expense[]): CategoryTotal[] {
  const totals = new Map<string, number>();
  for (const expense of expenses) {
    totals.set(
      expense.category,
      (totals.get(expense.category) ?? 0) + expense.amountCents,
    );
  }

  let all = 0;
  for (const cents of totals.values()) all += cents;

  return [...totals.entries()]
    .map(([category, cents]) => ({
      category,
      cents,
      percent: all > 0 ? Math.round((cents * 100) / all) : 0,
    }))
    .sort((a, b) => b.cents - a.cents || a.category.localeCompare(b.category));
}
