/*
 * File: budgetStatus.ts
 * Author: Douglas Dickens
 * Date: 2026-12-08
 *
 * Pure budget maths for PotLuck, with no database calls so it can be unit tested.
 * calculateBudgetStatus takes a limit and an amount spent (both in cents) plus the period,
 * and returns the remaining amount, the whole-number percent used and a warning level.
 * The level is "warning" at 80% or more and "over" at 100% or more, compared with integers
 * so rounding never moves a threshold. getPeriodStartDate returns the first day of the
 * current week (Monday) or month as a local "YYYY-MM-DD" string, or null for a budget that
 * never resets. periodLabel turns a period into text for the screens.
 */

// Types
export type BudgetPeriod = "weekly" | "monthly" | "never";
export type BudgetLevel = "ok" | "warning" | "over";

export type BudgetStatus = {
  spentCents: number;
  limitCents: number;
  remainingCents: number;
  percent: number;
  level: BudgetLevel;
  period: BudgetPeriod;
};

// Thresholds
export const WARNING_PERCENT = 80;
export const OVER_PERCENT = 100;

// Status calculation
export function calculateBudgetStatus(
  limitCents: number,
  spentCents: number,
  period: BudgetPeriod
): BudgetStatus {
  // compare spent * 100 with limit * threshold so no decimals are involved
  let level: BudgetLevel = "ok";
  if (spentCents * 100 >= limitCents * OVER_PERCENT) level = "over";
  else if (spentCents * 100 >= limitCents * WARNING_PERCENT) level = "warning";

  return {
    spentCents,
    limitCents,
    remainingCents: limitCents - spentCents,
    percent: limitCents > 0 ? Math.floor((spentCents * 100) / limitCents) : 0,
    level,
    period,
  };
}

// Period start date
export function getPeriodStartDate(period: BudgetPeriod, today: Date = new Date()): string | null {
  // never resets: no start date, so every expense counts
  if (period === "never") return null;

  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (period === "monthly") {
    start.setDate(1);
  } else {
    // getDay(): Sunday = 0 ... Saturday = 6, so step back to Monday
    const daysSinceMonday = (start.getDay() + 6) % 7;
    start.setDate(start.getDate() - daysSinceMonday);
  }
  return toLocalDateString(start);
}

// Helpers
// built from local parts; toISOString() would give tomorrow's UTC date in the evening
function toLocalDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

// Money formatting: 12345 -> "$123.45"
export function formatCents(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  return `${sign}$${(Math.abs(cents) / 100).toFixed(2)}`;
}

// Period label: "weekly" / "monthly" / "no reset"
export function periodLabel(period: BudgetPeriod): string {
  return period === "never" ? "no reset" : period;
}
