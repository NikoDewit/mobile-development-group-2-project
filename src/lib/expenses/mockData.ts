import type { Expense, Member } from "./draft";

// TEMP fake data. Replaced by real groups and members when Caelan's groups are merged.
export const CURRENT_USER_ID = "alex";

export const CATEGORIES = [
  "Eating out",
  "Groceries",
  "Transport",
  "Lodging",
  "Activities",
  "Other",
];

export type MockGroup = { id: string; name: string; members: Member[] };

export const GROUPS: MockGroup[] = [
  {
    id: "banff",
    name: "Banff Trip",
    members: [
      { id: "alex", name: "Alex" },
      { id: "priya", name: "Priya" },
      { id: "marcus", name: "Marcus" },
      { id: "jess", name: "Jess" },
    ],
  },
  {
    id: "apartment",
    name: "Apartment 4B",
    members: [
      { id: "alex", name: "Alex" },
      { id: "priya", name: "Priya" },
      { id: "jess", name: "Jess" },
    ],
  },
];

export function getGroup(groupId: string): MockGroup {
  return GROUPS.find((g) => g.id === groupId) ?? GROUPS[0];
}

const equal4 = (cents: number) =>
  ["alex", "priya", "marcus", "jess"].map((memberId) => ({ memberId, cents }));

// TEMP seed expenses from the Figma expense history (screen 2.6).
export const SEED_EXPENSES: Expense[] = [
  {
    id: "seed-1",
    groupId: "banff",
    description: "Dinner at Park Distillery",
    amountCents: 13800,
    payerId: "marcus",
    createdBy: "marcus",
    date: "2026-10-12",
    category: "Eating out",
    splitType: "amounts",
    splits: [
      { memberId: "alex", cents: 4000 },
      { memberId: "priya", cents: 3000 },
      { memberId: "marcus", cents: 3800 },
      { memberId: "jess", cents: 3000 },
    ],
  },
  {
    id: "seed-2",
    groupId: "banff",
    description: "Ski passes",
    amountCents: 26000,
    payerId: "jess",
    createdBy: "jess",
    date: "2026-10-12",
    category: "Activities",
    splitType: "equal",
    splits: equal4(6500),
  },
  {
    id: "seed-3",
    groupId: "banff",
    description: "Groceries",
    amountCents: 9640,
    payerId: "alex",
    createdBy: "alex",
    date: "2026-10-11",
    category: "Groceries",
    splitType: "equal",
    splits: equal4(2410),
  },
  {
    id: "seed-4",
    groupId: "banff",
    description: "Gas",
    amountCents: 7200,
    payerId: "marcus",
    createdBy: "marcus",
    date: "2026-10-11",
    category: "Transport",
    splitType: "equal",
    splits: equal4(1800),
  },
  {
    id: "seed-5",
    groupId: "banff",
    description: "Cabin rental",
    amountCents: 48000,
    payerId: "priya",
    createdBy: "priya",
    date: "2026-10-10",
    category: "Lodging",
    splitType: "equal",
    splits: equal4(12000),
  },
];
