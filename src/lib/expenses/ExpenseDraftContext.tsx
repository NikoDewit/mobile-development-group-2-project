import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  createEmptyDraft,
  type ExpenseDraft,
  type ExpenseGroup,
} from "./draft";
import { useExpenseGroup } from "./useExpenseGroup";

type DraftContextValue = {
  draft: ExpenseDraft;
  updateDraft: (patch: Partial<ExpenseDraft>) => void;
  /** Starts an empty draft in the same group (for "Add another") */
  resetDraft: () => void;
  /** The real group the draft belongs to (null until it has loaded) */
  group: ExpenseGroup | null;
  groupLoading: boolean;
  groupError: string | null;
  /** The signed-in user's id */
  currentUserId: string;
};

const ExpenseDraftContext = createContext<DraftContextValue | null>(null);

/**
 * Holds the expense being created while the user moves between the form,
 * payer picker, category picker and split screen. Mounted by the expense
 * layout, so a fresh draft starts every time the modal opens.
 * It also loads the real group named by draft.groupId, so every screen in the
 * flow reads the same group and members.
 */
export function ExpenseDraftProvider({
  initialDraft,
  currentUserId,
  children,
}: {
  initialDraft: ExpenseDraft;
  currentUserId: string;
  children: ReactNode;
}) {
  const [draft, setDraft] = useState(initialDraft);
  const {
    group,
    isLoading: groupLoading,
    error: groupError,
  } = useExpenseGroup(draft.groupId);

  const updateDraft = useCallback((patch: Partial<ExpenseDraft>) => {
    setDraft((prev) => {
      const next = { ...prev, ...patch };
      // A new amount or group makes a custom split out of date, so go back to equal.
      const changesTotal =
        ("amountText" in patch && patch.amountText !== prev.amountText) ||
        ("groupId" in patch && patch.groupId !== prev.groupId);
      if (changesTotal && !("split" in patch)) next.split = null;
      return next;
    });
  }, []);

  const resetDraft = useCallback(() => {
    setDraft((prev) => createEmptyDraft(prev.groupId, currentUserId));
  }, [currentUserId]);

  const value = useMemo(
    () => ({
      draft,
      updateDraft,
      resetDraft,
      group,
      groupLoading,
      groupError,
      currentUserId,
    }),
    [
      draft,
      updateDraft,
      resetDraft,
      group,
      groupLoading,
      groupError,
      currentUserId,
    ],
  );
  return (
    <ExpenseDraftContext.Provider value={value}>
      {children}
    </ExpenseDraftContext.Provider>
  );
}

export function useExpenseDraft(): DraftContextValue {
  const ctx = useContext(ExpenseDraftContext);
  if (!ctx)
    throw new Error("useExpenseDraft must be used inside ExpenseDraftProvider");
  return ctx;
}
