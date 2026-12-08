import type { Member } from "./draft";

// TEMP fake data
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
      { id: "alex", name: "Alex (you)" },
      { id: "priya", name: "Priya" },
      { id: "marcus", name: "Marcus" },
      { id: "jess", name: "Jess" },
    ],
  },
  {
    id: "apartment",
    name: "Apartment 4B",
    members: [
      { id: "alex", name: "Alex (you)" },
      { id: "priya", name: "Priya" },
      { id: "jess", name: "Jess" },
    ],
  },
];

export function getGroup(groupId: string): MockGroup {
  return GROUPS.find((g) => g.id === groupId) ?? GROUPS[0];
}
