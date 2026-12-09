import type { Tables } from "../../types/database";

type Expense = Tables<"expenses">;
type ExpenseSplit = Tables<"expense_splits">;
type Settlement = Tables<"settlements">;

export type BalanceDebt = {
  fromUser: string;
  toUser: string;
  amountCents: number;
};

export type MemberBalance = {
  userId: string;
  balanceCents: number;
  owesCents: number;
  owedCents: number;
};

export type BalanceResult = {
  debts: BalanceDebt[];
  balances: MemberBalance[];
};

/**
 * Calculates debts and net balances for one group.
 *
 * Positive balanceCents = the member is owed money.
 * Negative balanceCents = the member owes money.
 */
export function calculateBalances(
  groupId: number,
  expenses: Expense[],
  splits: ExpenseSplit[],
  settlements: Settlement[],
): BalanceResult {
  const groupExpenses = expenses.filter(
    (expense) => expense.group_id === groupId,
  );

  const expenseIds = new Set(groupExpenses.map((expense) => expense.id));

  const groupSplits = splits.filter((split) =>
    expenseIds.has(split.expense_id),
  );

  // Store the remaining debt for each direction between two users.
  const debts = new Map<string, BalanceDebt>();

  function addDebt(fromUser: string, toUser: string, amountCents: number) {
    if (fromUser === toUser || amountCents <= 0) return;

    const key = `${fromUser}:${toUser}`;
    const reverseKey = `${toUser}:${fromUser}`;

    const reverseDebt = debts.get(reverseKey);

    // Cancel out an existing debt in the opposite direction first.
    if (reverseDebt) {
      if (reverseDebt.amountCents > amountCents) {
        reverseDebt.amountCents -= amountCents;
        return;
      }

      debts.delete(reverseKey);

      const remaining = amountCents - reverseDebt.amountCents;

      if (remaining > 0) {
        debts.set(key, {
          fromUser,
          toUser,
          amountCents: remaining,
        });
      }

      return;
    }

    const existingDebt = debts.get(key);

    if (existingDebt) {
      existingDebt.amountCents += amountCents;
    } else {
      debts.set(key, {
        fromUser,
        toUser,
        amountCents,
      });
    }
  }

  // Calculate debts from expenses.
  for (const expense of groupExpenses) {
    const expenseSplits = groupSplits.filter(
      (split) => split.expense_id === expense.id,
    );

    const totalShares = expenseSplits.reduce(
      (total, split) => total + split.share_cents,
      0,
    );

    if (totalShares !== expense.amount_cents) {
      throw new Error(
        `Expense ${expense.id}: split total (${totalShares}) does not match expense amount (${expense.amount_cents}).`,
      );
    }

    for (const split of expenseSplits) {
      // The payer does not owe themselves.
      if (split.user_id === expense.paid_by) continue;

      addDebt(split.user_id, expense.paid_by, split.share_cents);
    }
  }

  // Apply confirmed settlements only.
  const confirmedSettlements = settlements.filter(
    (settlement) =>
      settlement.group_id === groupId && settlement.status === "confirmed",
  );

  for (const settlement of confirmedSettlements) {
    const key = `${settlement.from_user}:${settlement.to_user}`;
    const existingDebt = debts.get(key);

    // A settlement cannot reduce a debt below zero.
    if (!existingDebt) continue;

    existingDebt.amountCents -= settlement.amount_cents;

    if (existingDebt.amountCents <= 0) {
      debts.delete(key);
    }
  }

  const finalDebts = Array.from(debts.values()).filter(
    (debt) => debt.amountCents > 0,
  );

  // Calculate each member's net balance.
  const memberTotals = new Map<string, number>();

  for (const debt of finalDebts) {
    memberTotals.set(
      debt.fromUser,
      (memberTotals.get(debt.fromUser) ?? 0) - debt.amountCents,
    );

    memberTotals.set(
      debt.toUser,
      (memberTotals.get(debt.toUser) ?? 0) + debt.amountCents,
    );
  }

  const balances: MemberBalance[] = Array.from(memberTotals.entries())
    .map(([userId, balanceCents]) => ({
      userId,
      balanceCents,
      owesCents: Math.max(0, -balanceCents),
      owedCents: Math.max(0, balanceCents),
    }))
    .sort((a, b) => a.userId.localeCompare(b.userId));

  return {
    debts: finalDebts,
    balances,
  };
}
