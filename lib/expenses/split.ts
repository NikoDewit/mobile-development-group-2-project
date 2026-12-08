/**
 * Expense split logic (ADR-005).
 * All money is stored as whole CENTS (integers) to avoid floating-point errors.
 * Rule: shares must add up to the expense total; leftover cents go to the payer.
 */

export type Share = {
  memberId: string;
  cents: number;
};

export type SplitResult = {
  shares: Share[];
  assignedCents: number;
  /** Positive = still to assign, negative = over-assigned. */
  remainingCents: number;
  isValid: boolean;
};

/** "138.00" or 138 -> 13800. Invalid input -> 0. */
export function toCents(input: string | number): number {
  const value = typeof input === "number" ? input : parseFloat(input);
  return Number.isFinite(value) ? Math.round(value * 100) : 0;
}

/** 13800 -> "$138.00" */
export function formatCents(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  return `${sign}$${(Math.abs(cents) / 100).toFixed(2)}`;
}

function buildResult(totalCents: number, shares: Share[]): SplitResult {
  const assignedCents = shares.reduce((sum, s) => sum + s.cents, 0);
  const remainingCents = totalCents - assignedCents;
  return {
    shares,
    assignedCents,
    remainingCents,
    isValid:
      totalCents > 0 &&
      remainingCents === 0 &&
      shares.every((s) => s.cents >= 0),
  };
}

/** Split evenly. Any leftover cents go to the payer. */
export function splitEqual(
  totalCents: number,
  memberIds: string[],
  payerId: string,
): SplitResult {
  if (memberIds.length === 0) return buildResult(totalCents, []);

  const base = Math.floor(totalCents / memberIds.length);
  const leftover = totalCents - base * memberIds.length;
  const leftoverTo = memberIds.includes(payerId) ? payerId : memberIds[0];

  const shares = memberIds.map((memberId) => ({
    memberId,
    cents: base + (memberId === leftoverTo ? leftover : 0),
  }));
  return buildResult(totalCents, shares);
}

/** Each member's share typed in by the user, in cents. Reports what is left to assign. */
export function splitByAmounts(
  totalCents: number,
  amountsCents: Record<string, number>,
): SplitResult {
  const shares = Object.entries(amountsCents).map(([memberId, cents]) => ({
    memberId,
    cents,
  }));
  return buildResult(totalCents, shares);
}

/** Percentages must add up to 100. Rounding leftovers go to the payer. */
export function splitByPercent(
  totalCents: number,
  percents: Record<string, number>,
  payerId: string,
): SplitResult {
  // Work in basis points (1% = 100) so decimals like 33.33 stay exact.
  const entries = Object.entries(percents).map(
    ([memberId, pct]) => [memberId, Math.round(pct * 100)] as const,
  );
  const totalBasisPoints = entries.reduce((sum, [, bp]) => sum + bp, 0);

  const shares: Share[] = entries.map(([memberId, bp]) => ({
    memberId,
    cents: Math.floor((totalCents * bp) / 10000),
  }));

  if (totalBasisPoints === 10000) {
    const assigned = shares.reduce((sum, s) => sum + s.cents, 0);
    const target = shares.find((s) => s.memberId === payerId) ?? shares[0];
    if (target) target.cents += totalCents - assigned;
  }

  const result = buildResult(totalCents, shares);
  return { ...result, isValid: result.isValid && totalBasisPoints === 10000 };
}
