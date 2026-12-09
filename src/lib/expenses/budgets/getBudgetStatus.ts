/*
 * File: getBudgetStatus.ts
 * Author: Douglas Dickens
 * Date: 2026-12-08
 *
 * Looks up the signed-in user's budget status for one group. Used by the Budget screens
 * and by the warning banner on "Expense added". Input is a group id. It reads the user's
 * overall budget row (category is null) for that group, then sums only the user's own
 * share_cents from expense_splits for expenses dated in the current period.
 * Returns a BudgetStatus, or null when the user has no budget for the group.
 */

import { supabase } from "@/utils/supabase";
import {
  BudgetPeriod,
  BudgetStatus,
  calculateBudgetStatus,
  getPeriodStartDate,
} from "./budgetStatus";

export async function getBudgetStatus(groupId: number): Promise<BudgetStatus | null> {
  // Signed-in user
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  if (!user) return null;

  // Overall budget for this group
  const { data: budget, error: budgetError } = await supabase
    .from("budgets")
    .select("limit_cents, period")
    .eq("group_id", groupId)
    .eq("user_id", user.id)
    .is("category", null)
    .maybeSingle();
  if (budgetError) throw budgetError;
  if (!budget) return null;

  const period = budget.period as BudgetPeriod;
  const startDate = getPeriodStartDate(period);

  // Your shares this period ("your share only" rule)
  let query = supabase
    .from("expense_splits")
    .select("share_cents, expenses!inner(group_id, spent_on)")
    .eq("user_id", user.id)
    .eq("expenses.group_id", groupId);
  // a budget that never resets has no start date, so every expense counts
  if (startDate) query = query.gte("expenses.spent_on", startDate);
  const { data: splits, error: splitsError } = await query;
  if (splitsError) throw splitsError;

  const spentCents = (splits ?? []).reduce((sum, row) => sum + row.share_cents, 0);

  // Build the status
  return calculateBudgetStatus(budget.limit_cents, spentCents, period);
}