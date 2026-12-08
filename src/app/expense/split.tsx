/*
 * File: split.tsx (expense)
 * Author: Niko
 *
 * The split screen of the add expense flow (Figma 2.3 and 2.4).
 * It takes no props: it reads the amount, group and payer from the shared expense draft,
 * shows SplitEditor, and writes the chosen split back to the draft when the user taps Done.
 */

import { SplitEditor } from "@/components/expenses/SplitEditor";
import { useExpenseDraft } from "@/lib/expenses/ExpenseDraftContext";
import { CURRENT_USER_ID, getGroup } from "@/lib/expenses/mockData";
import { formatCents, toCents } from "@/lib/expenses/split";
import { Stack, useRouter } from "expo-router";

// Screen
export default function SplitScreen() {
  const router = useRouter();
  const { draft, updateDraft } = useExpenseDraft();
  const group = getGroup(draft.groupId);
  const totalCents = toCents(draft.amountText);

  return (
    <>
      <Stack.Screen options={{ title: `Split ${formatCents(totalCents)}` }} />
      <SplitEditor
        totalCents={totalCents}
        members={group.members}
        payerId={draft.payerId}
        currentUserId={CURRENT_USER_ID}
        initial={draft.split ?? undefined}
        onDone={(selection) => {
          updateDraft({ split: selection });
          router.back();
        }}
      />
    </>
  );
}
