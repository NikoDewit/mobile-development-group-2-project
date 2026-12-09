/*
 * File: budgets.ts
 * Author: Douglas Dickens
 * Date: 2026-12-09
 *
 * Supabase data access for the Budgets flow.
 * getBudgetOverview returns every group the signed-in user belongs to, paired with that user's budget status.
 * getMyBudget returns the user's overall budget for one group, and getMyPeriodShares lists the user's
 * expense shares for the current period. saveBudget creates or updates the overall budget, and deleteBudget
 * removes it. Every function returns { data, error }, where error is a readable message screens can display.
 */

import { supabase } from "@/utils/supabase";
import { getMyGroups, Group } from "@/services/groups";
import { BudgetPeriod, BudgetStatus, getPeriodStartDate } from "@/lib/expenses/budgets/budgetStatus";
import { getBudgetStatus } from "@/lib/expenses/budgets/getBudgetStatus";

// Types
export type BudgetResult<T> = { data: T | null; error: string | null };

export type GroupBudget = {
  group: Group;
  status: BudgetStatus | null; // null = no budget set for this group yet
};

export type MyBudget = { id: number; limitCents: number; period: BudgetPeriod };

export type PeriodShare = {
  expenseId: number;
  description: string;
  category: string;
  spentOn: string;
  shareCents: number;
};

// Helpers
async function getMyUserId(): Promise<string | null> {
  const { data: { user } } = await supabase.auth.getUser();
  return user?.id ?? null;
}

// Overview
export async function getBudgetOverview(): Promise<BudgetResult<GroupBudget[]>> {
  const groups = await getMyGroups();
  if (groups.error || !groups.data) return { data: null, error: groups.error };

  try {
    // one status lookup per group, run at the same time
    const statuses = await Promise.all(groups.data.map((g) => getBudgetStatus(g.id)));
    return {
      data: groups.data.map((group, i) => ({ group, status: statuses[i] })),
      error: null,
    };
  } catch {
    return { data: null, error: "Couldn't load your budgets. Try again." };
  }
}

// One budget row
export async function getMyBudget(groupId: number): Promise<BudgetResult<MyBudget>> {
  const userId = await getMyUserId();
  if (!userId) return { data: null, error: "You're signed out." };

  const { data, error } = await supabase
    .from("budgets")
    .select("id, limit_cents, period")
    .eq("group_id", groupId)
    .eq("user_id", userId)
    .is("category", null)
    .maybeSingle();

  if (error) return { data: null, error: "Couldn't load this budget. Try again." };
  if (!data) return { data: null, error: null }; // no budget is not an error
  return {
    data: { id: data.id, limitCents: data.limit_cents, period: data.period as BudgetPeriod },
    error: null,
  };
}

// Current user's shares this period
export async function getMyPeriodShares(
  groupId: number,
  period: BudgetPeriod
): Promise<BudgetResult<PeriodShare[]>> {
  const userId = await getMyUserId();
  if (!userId) return { data: null, error: "You're signed out." };

  let query = supabase
    .from("expense_splits")
    .select("share_cents, expenses!inner(id, description, category, spent_on, group_id)")
    .eq("user_id", userId)
    .eq("expenses.group_id", groupId);
  // a budget that never resets has no start date, so every expense counts
  const startDate = getPeriodStartDate(period);
  if (startDate) query = query.gte("expenses.spent_on", startDate);
  const { data, error } = await query;

  if (error) return { data: null, error: "Couldn't load this period's expenses." };

  const shares = (data ?? [])
    .map((row) => ({
      expenseId: row.expenses.id,
      description: row.expenses.description,
      category: row.expenses.category,
      spentOn: row.expenses.spent_on,
      shareCents: row.share_cents,
    }))
    .sort((a, b) => b.spentOn.localeCompare(a.spentOn)); // newest first
  return { data: shares, error: null };
}

// Save: update if it exists, otherwise insert
export async function saveBudget(
  groupId: number,
  limitCents: number,
  period: BudgetPeriod
): Promise<BudgetResult<true>> {
  const userId = await getMyUserId();
  if (!userId) return { data: null, error: "You're signed out." };

  const existing = await getMyBudget(groupId);
  if (existing.error) return { data: null, error: existing.error };

  const { error } = existing.data
    ? await supabase
        .from("budgets")
        .update({ limit_cents: limitCents, period })
        .eq("id", existing.data.id)
    : await supabase
        .from("budgets")
        .insert({ group_id: groupId, user_id: userId, category: null, limit_cents: limitCents, period });

  if (error) return { data: null, error: "Couldn't save your budget. Try again." };
  return { data: true, error: null };
}

// Delete
export async function deleteBudget(groupId: number): Promise<BudgetResult<true>> {
  const userId = await getMyUserId();
  if (!userId) return { data: null, error: "You're signed out." };

  const { error } = await supabase
    .from("budgets")
    .delete()
    .eq("group_id", groupId)
    .eq("user_id", userId)
    .is("category", null);

  if (error) return { data: null, error: "Couldn't remove your budget. Try again." };
  return { data: true, error: null };
}