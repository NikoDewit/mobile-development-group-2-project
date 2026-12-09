// all the supabase calls for groups: loading my groups, one group, creating and joining
// every function returns { data, error } so screens can show the error without handling supabase objects

import { supabase } from "@/utils/supabase";

// a member of a group, with their profile info for the avatars and names
export type GroupMember = {
  user_id: string;
  role: "owner" | "member";
  profiles: {
    full_name: string | null;
    avatar_url: string | null;
  } | null;
};

// a group with its members
export type Group = {
  id: number;
  name: string;
  invite_code: string;
  created_at: string;
  group_members: GroupMember[];
};

export type GroupResult<T> = {
  data: T | null;
  error: string | null;
};

// the columns we want back, including each member's name and avatar
// this works because group_members.user_id points at profiles.id
const GROUP_COLUMNS = `
  id,
  name,
  invite_code,
  created_at,
  group_members (
    user_id,
    role,
    profiles ( full_name, avatar_url )
  )
`;

// get every group i'm in, newest first
// the access rules only return groups i'm a member of, so no filter needed
export async function getMyGroups(): Promise<GroupResult<Group[]>> {
  const { data, error } = await supabase
    .from("groups")
    .select(GROUP_COLUMNS)
    .order("created_at", { ascending: false });

  if (error)
    return { data: null, error: "Couldn't load your groups. Try again." };
  return { data: data as unknown as Group[], error: null };
}

// get one group by its id (for the group info and invite screens)
export async function getGroup(groupId: number): Promise<GroupResult<Group>> {
  const { data, error } = await supabase
    .from("groups")
    .select(GROUP_COLUMNS)
    .eq("id", groupId)
    .single();

  if (error) return { data: null, error: "Couldn't load this group." };
  return { data: data as unknown as Group, error: null };
}

// create a group, the database makes the invite code and adds me as the owner
export async function createGroup(
  name: string,
): Promise<GroupResult<{ id: number }>> {
  const { data, error } = await supabase.rpc("create_group", {
    p_name: name.trim(),
  });

  if (error)
    return { data: null, error: "Couldn't create the group. Try again." };
  return { data: { id: data.id }, error: null };
}

// join a group with an invite code, safe to call if i'm already in it
export async function joinGroupByCode(
  code: string,
): Promise<GroupResult<{ id: number }>> {
  const { data, error } = await supabase.rpc("join_group_by_code", {
    p_code: code.trim().toUpperCase(),
  });

  // the database sends back a readable message for a wrong code, so show that one
  if (error) {
    const message = error.message.includes("doesn't match")
      ? "Code not found."
      : "Couldn't join the group. Try again.";
    return { data: null, error: message };
  }
  return { data: { id: data.id }, error: null };
}
