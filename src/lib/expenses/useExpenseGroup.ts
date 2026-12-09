/*
 * File: useExpenseGroup.ts
 * Author: Niko
 *
 * Loads one real group and its members for the expense screens.
 * It takes the group id as text (the database ids are numbers, the expense screens use text) and
 * returns { group, isLoading, error }. group has the shape the expense screens need:
 * { id, name, members: [{ id, name }] }, built from services/groups.ts.
 * An empty or invalid id gives group = null with no error, which means "no group chosen yet".
 */

import { getGroup } from "@/services/groups";
import { useEffect, useState } from "react";
import type { ExpenseGroup } from "./draft";

type State = {
  group: ExpenseGroup | null;
  isLoading: boolean;
  error: string | null;
};

// Hook
export function useExpenseGroup(groupId: string): State {
  const numericId = Number(groupId);
  const hasGroup = groupId !== "" && Number.isInteger(numericId);

  const [state, setState] = useState<State>({
    group: null,
    isLoading: hasGroup,
    error: null,
  });

  useEffect(() => {
    if (!hasGroup) {
      setState({ group: null, isLoading: false, error: null });
      return;
    }
    let cancelled = false;
    setState((prev) => ({ ...prev, isLoading: true, error: null }));

    async function load() {
      const result = await getGroup(numericId);
      if (cancelled) return;
      if (result.error || !result.data) {
        setState({ group: null, isLoading: false, error: result.error });
        return;
      }
      const loaded = result.data;
      setState({
        group: {
          id: String(loaded.id),
          name: loaded.name,
          members: loaded.group_members.map((m) => ({
            id: m.user_id,
            name: m.profiles?.full_name?.trim() || "Member",
          })),
        },
        isLoading: false,
        error: null,
      });
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [hasGroup, numericId]);

  return state;
}
