import type { Tables } from "../../../types/database";
import { calculateBalances } from "../calculateBalances";

type Expense = Tables<"expenses">;
type ExpenseSplit = Tables<"expense_splits">;
type Settlement = Tables<"settlements">;

const expenses: Expense[] = [
  {
    id: 1,
    group_id: 1,
    amount_cents: 3000,
    paid_by: "user-a",
    created_by: "user-a",
    description: "Dinner",
    category: "Food",
    created_at: "2026-12-08T12:00:00Z",
    spent_on: "2026-12-08",
    split_type: "equal",
  },
];

const splits: ExpenseSplit[] = [
  { id: 1, expense_id: 1, user_id: "user-a", share_cents: 1500 },
  { id: 2, expense_id: 1, user_id: "user-b", share_cents: 1500 },
];

const noSettlements: Settlement[] = [];

describe("calculateBalances", () => {
  test("calculates what another member owes the payer", () => {
    const result = calculateBalances(1, expenses, splits, noSettlements);

    expect(result.debts).toEqual([
      {
        fromUser: "user-b",
        toUser: "user-a",
        amountCents: 1500,
      },
    ]);

    expect(result.balances).toContainEqual({
      userId: "user-a",
      balanceCents: 1500,
      owesCents: 0,
      owedCents: 1500,
    });

    expect(result.balances).toContainEqual({
      userId: "user-b",
      balanceCents: -1500,
      owesCents: 1500,
      owedCents: 0,
    });
  });

  test("ignores expenses from other groups", () => {
    const result = calculateBalances(2, expenses, splits, noSettlements);

    expect(result.debts).toHaveLength(0);
    expect(result.balances).toHaveLength(0);
  });

  test("cancels debts in opposite directions", () => {
    const secondExpense: Expense = {
      ...expenses[0],
      id: 2,
      paid_by: "user-b",
    };

    const secondSplits: ExpenseSplit[] = [
      { id: 3, expense_id: 2, user_id: "user-a", share_cents: 1500 },
      { id: 4, expense_id: 2, user_id: "user-b", share_cents: 1500 },
    ];

    const result = calculateBalances(
      1,
      [...expenses, secondExpense],
      [...splits, ...secondSplits],
      noSettlements,
    );

    expect(result.debts).toHaveLength(0);
    expect(result.balances).toHaveLength(0);
  });

  test("reduces debt after a confirmed settlement", () => {
    const settlements: Settlement[] = [
      {
        id: 1,
        group_id: 1,
        from_user: "user-b",
        to_user: "user-a",
        amount_cents: 500,
        status: "confirmed",
        confirmed_at: "2026-12-08T13:00:00Z",
        created_at: "2026-12-08T12:30:00Z",
      },
    ];

    const result = calculateBalances(1, expenses, splits, settlements);

    expect(result.debts[0].amountCents).toBe(1000);
  });

  test("does not reduce debt for pending settlements", () => {
    const settlements: Settlement[] = [
      {
        id: 1,
        group_id: 1,
        from_user: "user-b",
        to_user: "user-a",
        amount_cents: 500,
        status: "pending",
        confirmed_at: null,
        created_at: "2026-12-08T12:30:00Z",
      },
    ];

    const result = calculateBalances(1, expenses, splits, settlements);

    expect(result.debts[0].amountCents).toBe(1500);
  });

  test("does not reduce debt for cancelled settlements", () => {
    const settlements: Settlement[] = [
      {
        id: 1,
        group_id: 1,
        from_user: "user-b",
        to_user: "user-a",
        amount_cents: 500,
        status: "cancelled",
        confirmed_at: null,
        created_at: "2026-12-08T12:30:00Z",
      },
    ];

    const result = calculateBalances(1, expenses, splits, settlements);

    expect(result.debts[0].amountCents).toBe(1500);
  });

  test("throws an error when expense splits do not add up", () => {
    const invalidSplits: ExpenseSplit[] = [
      { id: 1, expense_id: 1, user_id: "user-a", share_cents: 1000 },
      { id: 2, expense_id: 1, user_id: "user-b", share_cents: 1000 },
    ];

    expect(() =>
      calculateBalances(1, expenses, invalidSplits, noSettlements),
    ).toThrow("split total");
  });
});
