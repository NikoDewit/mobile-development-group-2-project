import { Stack, useRouter } from "expo-router";
import { SplitEditor } from "../components/expenses/SplitEditor";
import type { Member } from "../lib/expenses/draft";
import { formatCents, toCents } from "../lib/expenses/split";

// TEMP fake data.
// replace this with the draft coming from the Add expense form.
const FAKE_TOTAL_CENTS = toCents("138.00");
const FAKE_PAYER_ID = "marcus";
const FAKE_MEMBERS: Member[] = [
  { id: "alex", name: "Alex (you)" },
  { id: "priya", name: "Priya" },
  { id: "marcus", name: "Marcus" },
  { id: "jess", name: "Jess" },
];

export default function SplitScreen() {
  const router = useRouter();

  return (
    <>
      <Stack.Screen
        options={{ title: `Split ${formatCents(FAKE_TOTAL_CENTS)}` }}
      />
      <SplitEditor
        totalCents={FAKE_TOTAL_CENTS}
        members={FAKE_MEMBERS}
        payerId={FAKE_PAYER_ID}
        onDone={() => router.back()}
      />
    </>
  );
}
