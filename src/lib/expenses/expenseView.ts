/*
 * File: expenseView.ts
 * Author: Niko
 *
 * Pure helpers that turn saved expenses into what the expense history screen shows:
 * filtering (All, You paid, Category), grouping by date, totals, and "you owe / you lent" amounts.
 * They take plain Expense values and return plain values, with no React or database code,
 * so they are easy to read and to check on their own.
 * All money is whole cents.
 */

import {
  formatShortDate,
  parseISODate,
  type Expense,
  type Member,
  type SplitMode,
} from "./draft";
import { formatCents } from "./split";

// Types
export type ExpenseFilter =
  | { kind: "all" }
  | { kind: "paid" }
  | { kind: "category"; category: string | null };

export type DateSection = { date: string; data: Expense[] };

// Your position
/** How much of an expense is yours, in cents. */
export function yourShareCents(expense: Expense, userId: string): number {
  return expense.splits.find((s) => s.memberId === userId)?.cents ?? 0;
}

/**
 * Your position on one expense, in cents.
 * Positive = you lent (others owe you), negative = you owe, 0 = not involved.
 */
export function positionCents(expense: Expense, userId: string): number {
  const share = yourShareCents(expense, userId);
  // 0 - share (not -share) so a share of 0 gives 0, never -0
  return expense.payerId === userId ? expense.amountCents - share : 0 - share;
}

/** 7230 -> "+$72.30", -4000 -> "-$40.00" */
export function formatSignedCents(cents: number): string {
  return cents > 0 ? `+${formatCents(cents)}` : formatCents(cents);
}

// Filtering and grouping
export function filterExpenses(
  expenses: Expense[],
  filter: ExpenseFilter,
  userId: string,
): Expense[] {
  switch (filter.kind) {
    case "paid":
      return expenses.filter((e) => e.payerId === userId);
    case "category":
      return filter.category
        ? expenses.filter((e) => e.category === filter.category)
        : expenses;
    default:
      return expenses;
  }
}

/** Groups by date, newest date first. Order within a day is kept. */
export function groupByDate(expenses: Expense[]): DateSection[] {
  const byDate = new Map<string, Expense[]>();
  for (const expense of expenses) {
    byDate.set(expense.date, [...(byDate.get(expense.date) ?? []), expense]);
  }
  return [...byDate.entries()]
    .sort(([a], [b]) => (a < b ? 1 : a > b ? -1 : 0))
    .map(([date, data]) => ({ date, data }));
}

// Totals and labels
export function totalCents(expenses: Expense[]): number {
  return expenses.reduce((sum, e) => sum + e.amountCents, 0);
}

export function uniqueCategories(expenses: Expense[]): string[] {
  return [...new Set(expenses.map((e) => e.category))].sort();
}

/** "You" for the signed-in user, otherwise the member's name. */
export function nameFor(
  members: Member[],
  memberId: string,
  currentUserId: string,
): string {
  if (memberId === currentUserId) return "You";
  return members.find((m) => m.id === memberId)?.name ?? "Someone";
}

// Detail and delete
/** Only the person who added or paid an expense can change it (same rule as the database). */
export function canEditExpense(expense: Expense, userId: string): boolean {
  return expense.payerId === userId || expense.createdBy === userId;
}

/** "amounts" -> "Custom amounts" */
export function splitTypeLabel(type: SplitMode): string {
  if (type === "amounts") return "Custom amounts";
  if (type === "percent") return "Percent";
  return "Equal";
}

/** The text of the delete confirmation: what is removed and that it cannot be undone. */
export function deleteDialogMessage(
  expense: Expense,
  members: Member[],
  groupName: string,
  currentUserId: string,
): string {
  const payer = nameFor(members, expense.payerId, currentUserId);
  const who = payer === "You" ? "you" : payer;
  const date = formatShortDate(parseISODate(expense.date));
  return `${formatCents(expense.amountCents)} paid by ${who} on ${date}. Everyone's share is removed and ${groupName} balances update. This can't be undone.`;
}
