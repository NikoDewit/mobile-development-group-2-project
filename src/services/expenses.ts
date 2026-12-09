/*
 * File: expenses.ts
 * Author: Niko
 *
 * The one place the app reads and writes expenses. Screens call these five functions with plain
 * values (a group id, an expense id, or an ExpensePayload from lib/expenses/draft.ts) and get
 * Expense objects back. Ids are text in the app and numbers in the database, so they are
 * converted here and nowhere else.
 *
 * Each expense is one row in `expenses` plus one row per person in `expense_splits` (ADR-005),
 * with amounts in integer cents. Row Level Security in Supabase decides who may do what: group
 * members read and add, only the person who added or paid an expense can change or delete it.
 * When something fails these functions throw an Error, and the hooks and screens show a message.
 */

import type { Expense, ExpensePayload } from "../lib/expenses/draft";
import { supabase } from "../utils/supabase";

// An expense row with its splits attached, as one query returns it
type ExpenseRow = {
  id: number;
  group_id: number;
  paid_by: string;
  created_by: string;
  description: string;
  amount_cents: number;
  category: string;
  split_type: string;
  spent_on: string;
  expense_splits: { user_id: string; share_cents: number }[];
};

const EXPENSE_COLUMNS =
  "id, group_id, paid_by, created_by, description, amount_cents, category, split_type, spent_on, expense_splits(user_id, share_cents)";

// Database row to the Expense the screens use
function toExpense(row: ExpenseRow): Expense {
  return {
    id: String(row.id),
    groupId: String(row.group_id),
    description: row.description,
    amountCents: row.amount_cents,
    payerId: row.paid_by,
    createdBy: row.created_by,
    date: row.spent_on,
    category: row.category,
    splitType: row.split_type as Expense["splitType"],
    splits: row.expense_splits.map((s) => ({
      memberId: s.user_id,
      cents: s.share_cents,
    })),
  };
}

// The text id used by the screens to the number the database uses (null if it is not a number)
function toDbId(id: string): number | null {
  const n = Number(id);
  return id !== "" && Number.isInteger(n) ? n : null;
}

// The columns of the expenses table that come from the form
function expenseColumns(payload: ExpensePayload) {
  return {
    paid_by: payload.payerId,
    description: payload.description,
    amount_cents: payload.amountCents,
    category: payload.category,
    split_type: payload.splitType,
    spent_on: payload.date,
  };
}

// Read
export async function listExpenses(groupId: string): Promise<Expense[]> {
  const dbGroupId = toDbId(groupId);
  if (dbGroupId === null) return [];

  const { data, error } = await supabase
    .from("expenses")
    .select(EXPENSE_COLUMNS)
    .eq("group_id", dbGroupId)
    .order("spent_on", { ascending: false })
    .order("created_at", { ascending: false })
    .order("id", { referencedTable: "expense_splits" });

  if (error) throw new Error(error.message);
  return (data as unknown as ExpenseRow[]).map(toExpense);
}

export async function getExpense(id: string): Promise<Expense | null> {
  const dbId = toDbId(id);
  if (dbId === null) return null;

  const { data, error } = await supabase
    .from("expenses")
    .select(EXPENSE_COLUMNS)
    .eq("id", dbId)
    .order("id", { referencedTable: "expense_splits" })
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data ? toExpense(data as unknown as ExpenseRow) : null;
}

// Write
export async function createExpense(payload: ExpensePayload): Promise<Expense> {
  const dbGroupId = toDbId(payload.groupId);
  if (dbGroupId === null) throw new Error("Choose a group first.");

  // created_by is the signed-in user's id from the auth session
  const { data: sessionData } = await supabase.auth.getSession();
  const userId = sessionData.session?.user.id;
  if (!userId) throw new Error("You need to be signed in to add an expense.");

  const { data: inserted, error } = await supabase
    .from("expenses")
    .insert({
      group_id: dbGroupId,
      created_by: userId,
      ...expenseColumns(payload),
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);

  const { error: splitError } = await supabase.from("expense_splits").insert(
    payload.splits.map((s) => ({
      expense_id: inserted.id,
      user_id: s.memberId,
      share_cents: s.cents,
    })),
  );
  if (splitError) {
    // Don't leave an expense with no shares behind
    await supabase.from("expenses").delete().eq("id", inserted.id);
    throw new Error(splitError.message);
  }

  const created = await getExpense(String(inserted.id));
  if (!created)
    throw new Error("The expense was saved but could not be loaded.");
  return created;
}

export async function updateExpense(
  id: string,
  payload: ExpensePayload,
): Promise<Expense> {
  const dbId = toDbId(id);
  if (dbId === null) throw new Error("That expense no longer exists.");

  // The group of an expense never changes, so group_id is not updated
  const { data: updated, error } = await supabase
    .from("expenses")
    .update(expenseColumns(payload))
    .eq("id", dbId)
    .select("id");
  if (error) throw new Error(error.message);
  if (!updated || updated.length === 0) {
    // Security rules hide rows you may not change, so "no rows" covers both cases
    throw new Error("That expense no longer exists, or you can't change it.");
  }

  // Add or change each person's share, then remove shares of people who are no longer in it
  const rows = payload.splits.map((s) => ({
    expense_id: dbId,
    user_id: s.memberId,
    share_cents: s.cents,
  }));
  const { error: upsertError } = await supabase
    .from("expense_splits")
    .upsert(rows, { onConflict: "expense_id,user_id" });
  if (upsertError) throw new Error(upsertError.message);

  const keptIds = payload.splits.map((s) => s.memberId).join(",");
  const { error: removeError } = await supabase
    .from("expense_splits")
    .delete()
    .eq("expense_id", dbId)
    .not("user_id", "in", `(${keptIds})`);
  if (removeError) throw new Error(removeError.message);

  const saved = await getExpense(id);
  if (!saved) throw new Error("That expense no longer exists.");
  return saved;
}

export async function deleteExpense(id: string): Promise<void> {
  const dbId = toDbId(id);
  if (dbId === null) return;

  // The shares are deleted with it (on delete cascade)
  const { data: deleted, error } = await supabase
    .from("expenses")
    .delete()
    .eq("id", dbId)
    .select("id");
  if (error) throw new Error(error.message);
  if (!deleted || deleted.length === 0) {
    throw new Error("That expense no longer exists, or you can't delete it.");
  }
}
