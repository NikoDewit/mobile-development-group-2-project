import { splitEqual, toCents, type Share } from "./split";

export type Member = { id: string; name: string };

/** A group as the expense screens need it: id as text, and its members. */
export type ExpenseGroup = { id: string; name: string; members: Member[] };

export type SplitMode = "equal" | "amounts" | "percent";

/** What the user chose on the split screen. */
export type SplitSelection = {
  mode: SplitMode;
  shares: Share[];
  percentText: Record<string, string>;
};

/** The expense being typed into the Add expense form (not saved yet). */
export type ExpenseDraft = {
  amountText: string;
  description: string;
  groupId: string;
  payerId: string;
  date: Date;
  category: string;
  /** null = default equal split */
  split: SplitSelection | null;
};

/** What gets sent to the database when the expense is saved (Step 5). */
export type ExpensePayload = {
  groupId: string;
  description: string;
  amountCents: number;
  payerId: string;
  date: string; // YYYY-MM-DD
  category: string;
  splitType: SplitMode; // saved as split_type
  splits: Share[]; // one row per person (ADR-005)
};

/** A saved expense: the payload plus its id and who added it (created_by). */
export type Expense = ExpensePayload & { id: string; createdBy: string };

export function createEmptyDraft(
  groupId: string,
  payerId: string,
  today: Date = new Date(),
  category = "Eating out",
): ExpenseDraft {
  return {
    amountText: "",
    description: "",
    groupId,
    payerId,
    date: today,
    category,
    split: null,
  };
}

/** Keeps digits and one decimal point, max 2 decimals. "12.345" -> "12.34". */
export function sanitizeAmountInput(text: string): string {
  const cleaned = text.replace(",", ".").replace(/[^0-9.]/g, "");
  const [whole, decimals] = cleaned.split(".");
  if (decimals === undefined) return whole;
  return `${whole}.${decimals.slice(0, 2)}`;
}

/** Save expense stays disabled until amount and description are filled. */
export function isDraftReady(draft: ExpenseDraft): boolean {
  return toCents(draft.amountText) > 0 && draft.description.trim() !== "";
}

/**
 * Turns the draft into the record to save. Returns null if it is incomplete
 * or the shares do not add up to the total (ADR-005).
 */
export function buildExpensePayload(
  draft: ExpenseDraft,
  memberIds: string[],
): ExpensePayload | null {
  if (!isDraftReady(draft)) return null;
  const amountCents = toCents(draft.amountText);

  const splits =
    draft.split && draft.split.mode !== "equal"
      ? draft.split.shares
      : splitEqual(amountCents, memberIds, draft.payerId).shares;

  const total = splits.reduce((sum, s) => sum + s.cents, 0);
  if (total !== amountCents || splits.some((s) => s.cents < 0)) return null;

  return {
    groupId: draft.groupId,
    description: draft.description.trim(),
    amountCents,
    payerId: draft.payerId,
    date: toISODate(draft.date),
    category: draft.category,
    splitType: draft.split?.mode ?? "equal",
    splits,
  };
}

/** "Alex" -> "Alex (you)" for the signed-in user, other names unchanged. */
export function memberLabel(member: Member, currentUserId: string): string {
  return member.id === currentUserId ? `${member.name} (you)` : member.name;
}

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** Date(2026, 9, 12) -> "Oct 12" */
export function formatShortDate(date: Date): string {
  return `${MONTHS[date.getMonth()]} ${date.getDate()}`;
}

/** Local date as YYYY-MM-DD (avoids the UTC shift of toISOString). */
export function toISODate(date: Date): string {
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${mm}-${dd}`;
}

/** Moves a date by whole days. Handles month and year changes. */
export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

/** "2026-10-12" -> local Date (avoids the UTC shift of new Date(string)). */
export function parseISODate(iso: string): Date {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, month - 1, day);
}

/**
 * Turns a saved expense back into a form draft, so the Add expense form can edit it.
 * The saved shares are kept as the split, so saving without changes gives the same expense.
 */
export function draftFromExpense(expense: Expense): ExpenseDraft {
  // Percent splits are stored as cents, so work the percentages back out for the split screen
  const percentText: Record<string, string> = {};
  if (expense.splitType === "percent" && expense.amountCents > 0) {
    for (const share of expense.splits) {
      percentText[share.memberId] = String(
        Math.round((share.cents / expense.amountCents) * 10000) / 100,
      );
    }
  }

  return {
    amountText: (expense.amountCents / 100).toFixed(2),
    description: expense.description,
    groupId: expense.groupId,
    payerId: expense.payerId,
    date: parseISODate(expense.date),
    category: expense.category,
    split: {
      mode: expense.splitType,
      shares: expense.splits,
      percentText,
    },
  };
}
