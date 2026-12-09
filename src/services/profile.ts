// supabase calls for the logged in user's profile: load it and save changes
// every function returns { data, error } like the other services

import { supabase } from "@/utils/supabase";

export type AppearanceSetting = "system" | "light" | "dark";

export type Profile = {
  id: string;
  full_name: string | null;
  email: string | null;
  etransfer_email: string | null;
  appearance: AppearanceSetting;
};

export type ProfileResult<T> = {
  data: T | null;
  error: string | null;
};

// the only fields a user is allowed to change, the database blocks the rest
export type ProfileChanges = Partial<
  Pick<Profile, "full_name" | "etransfer_email" | "appearance">
>;

// load my profile row
export async function getMyProfile(
  userId: string,
): Promise<ProfileResult<Profile>> {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, email, etransfer_email, appearance")
    .eq("id", userId)
    .single();

  if (error) return { data: null, error: "Couldn't load your profile." };
  return { data: data as Profile, error: null };
}

// save changes to my name, e-transfer email or appearance
export async function updateMyProfile(
  userId: string,
  changes: ProfileChanges,
): Promise<ProfileResult<null>> {
  const { error } = await supabase
    .from("profiles")
    .update(changes)
    .eq("id", userId);

  if (error)
    return { data: null, error: "Couldn't save your changes. Try again." };
  return { data: null, error: null };
}
