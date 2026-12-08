import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { ExpenseDraft } from "./draft";

type DraftContextValue = {
  draft: ExpenseDraft;
  updateDraft: (patch: Partial<ExpenseDraft>) => void;
};

const ExpenseDraftContext = createContext<DraftContextValue | null>(null);

/**
 * Holds the expense being created while the user moves between the form,
 * payer picker, category picker and split screen. Mounted by the expense
 * layout, so a fresh draft starts every time the modal opens.
 */
export function ExpenseDraftProvider({
  initialDraft,
  children,
}: {
  initialDraft: ExpenseDraft;
  children: ReactNode;
}) {
  const [draft, setDraft] = useState(initialDraft);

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

  const value = useMemo(() => ({ draft, updateDraft }), [draft, updateDraft]);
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
