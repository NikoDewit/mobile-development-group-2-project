/*
 * File: expenses.ts
 * Author: Niko
 *
 * The one place the app reads and writes expenses. Screens call these five functions with plain
 * values (a group id, an expense id, or an ExpensePayload from lib/expenses/draft.ts) and get
 * Expense objects back.
 *
 * TEMPORARY: the expenses live in memory for now, seeded with the Figma sample data, so they reset
 * when the app reloads. Step 5 replaces the inside of each function with Supabase calls to the
 * expenses and expense_splits tables (same names, same arguments, same results), so no screen changes.
 */

import type { Expense, ExpensePayload } from "../lib/expenses/draft";
import { CURRENT_USER_ID, SEED_EXPENSES } from "../lib/expenses/mockData";
import { supabase } from "../utils/supabase";

// In-memory stand-in for the database
let expenses: Expense[] = [...SEED_EXPENSES];
let nextId = 1;

// Read
export async function listExpenses(groupId: string): Promise<Expense[]> {
  return expenses.filter((e) => e.groupId === groupId);
}

export async function getExpense(id: string): Promise<Expense | null> {
  return expenses.find((e) => e.id === id) ?? null;
}

export async function createExpense(payload: ExpensePayload): Promise<Expense> {
  // created_by is the signed-in user's id from the auth session
  const { data } = await supabase.auth.getSession();
  const expense: Expense = {
    ...payload,
    id: `local-${nextId++}`,
    createdBy: data.session?.user.id ?? CURRENT_USER_ID,
  };
  expenses = [...expenses, expense];
  return expense;
}

export async function updateExpense(
  id: string,
  payload: ExpensePayload,
): Promise<Expense> {
  const existing = expenses.find((e) => e.id === id);
  if (!existing) {
    throw new Error("That expense no longer exists.");
  }
  const updated: Expense = { ...payload, id, createdBy: existing.createdBy };
  expenses = expenses.map((e) => (e.id === id ? updated : e));
  return updated;
}

export async function deleteExpense(id: string): Promise<void> {
  expenses = expenses.filter((e) => e.id !== id);
}

// Only for tests: put the memory back to the seed data
export function resetExpenses(): void {
  expenses = [...SEED_EXPENSES];
  nextId = 1;
}
