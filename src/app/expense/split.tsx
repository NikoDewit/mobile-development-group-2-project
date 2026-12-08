import { Stack, useRouter } from "expo-router";
import { SplitEditor } from "../../components/expenses/SplitEditor";
import { useExpenseDraft } from "../../lib/expenses/ExpenseDraftContext";
import { getGroup } from "../../lib/expenses/mockData";
import { formatCents, toCents } from "../../lib/expenses/split";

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
        initial={draft.split ?? undefined}
        onDone={(selection) => {
          updateDraft({ split: selection });
          router.back();
        }}
      />
    </>
  );
}
