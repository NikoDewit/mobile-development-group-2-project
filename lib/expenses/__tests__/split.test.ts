import {
  formatCents,
  splitByAmounts,
  splitByPercent,
  splitEqual,
  toCents,
} from "../split";

describe("toCents / formatCents", () => {
  it("converts dollars to whole cents without float errors", () => {
    expect(toCents("138.00")).toBe(13800);
    expect(toCents("19.99")).toBe(1999);
    expect(toCents(0.1 + 0.2)).toBe(30);
  });

  it("returns 0 for invalid input", () => {
    expect(toCents("abc")).toBe(0);
    expect(toCents("")).toBe(0);
  });

  it("formats cents as dollars", () => {
    expect(formatCents(13800)).toBe("$138.00");
    expect(formatCents(5)).toBe("$0.05");
  });
});

describe("splitEqual", () => {
  it("splits $138.00 evenly between 4 people", () => {
    const r = splitEqual(13800, ["alex", "priya", "marcus", "jess"], "marcus");
    expect(r.shares.map((s) => s.cents)).toEqual([3450, 3450, 3450, 3450]);
    expect(r.isValid).toBe(true);
  });

  it("gives leftover cents to the payer and still adds up", () => {
    const r = splitEqual(1000, ["a", "b", "c"], "b");
    expect(r.shares).toEqual([
      { memberId: "a", cents: 333 },
      { memberId: "b", cents: 334 },
      { memberId: "c", cents: 333 },
    ]);
    expect(r.assignedCents).toBe(1000);
    expect(r.isValid).toBe(true);
  });

  it("handles an empty member list", () => {
    expect(splitEqual(1000, [], "a").isValid).toBe(false);
  });
});

describe("splitByAmounts", () => {
  it("is invalid and reports $8.00 remaining (Figma screen 2.3)", () => {
    const r = splitByAmounts(13800, {
      alex: 4000,
      priya: 3000,
      marcus: 3000,
      jess: 3000,
    });
    expect(r.assignedCents).toBe(13000);
    expect(r.remainingCents).toBe(800);
    expect(r.isValid).toBe(false);
  });

  it("is valid when shares equal the total (Figma screen 2.4)", () => {
    const r = splitByAmounts(13800, {
      alex: 4000,
      priya: 3000,
      marcus: 3800,
      jess: 3000,
    });
    expect(r.remainingCents).toBe(0);
    expect(r.isValid).toBe(true);
  });

  it("is invalid when over-assigned or a share is negative", () => {
    expect(splitByAmounts(1000, { a: 600, b: 600 }).isValid).toBe(false);
    expect(splitByAmounts(1000, { a: 1500, b: -500 }).isValid).toBe(false);
  });
});

describe("splitByPercent", () => {
  it("splits by percentage", () => {
    const r = splitByPercent(13800, { a: 30, b: 20, c: 25, d: 25 }, "a");
    expect(r.shares.map((s) => s.cents)).toEqual([4140, 2760, 3450, 3450]);
    expect(r.isValid).toBe(true);
  });

  it("gives rounding leftovers to the payer", () => {
    const r = splitByPercent(1001, { a: 50, b: 50 }, "b");
    expect(r.shares).toEqual([
      { memberId: "a", cents: 500 },
      { memberId: "b", cents: 501 },
    ]);
    expect(r.isValid).toBe(true);
  });

  it("is invalid when percentages do not add up to 100", () => {
    const r = splitByPercent(10000, { a: 33.33, b: 33.33, c: 33.33 }, "a");
    expect(r.isValid).toBe(false);
  });
});
