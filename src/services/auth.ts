/*
 * the place the app talks to Supabase Auth directly. Screens call signUpWithEmail,
 * signInWithEmail and signOut with plain form values (email, password and, for sign-up, a full name). 
 * Each function trims input, calls Supabase, and turns Supabase's error into a short message a user can read.
 * 
 * Every function returns an AuthResult ({ error: string | null }) so the login and create
 * account screens can show the error state without handling Supabase error objects.
 */

import type { AuthError } from "@supabase/supabase-js";
import { supabase } from "@/utils/supabase";

export type AuthResult = {
  /** null when the call worked, otherwise a message to show the user */
  error: string | null;
  /** true when sign-up worked but the user must confirm their email before logging in */
  needsEmailConfirmation?: boolean;
};

// Error messages
function toReadableMessage(error: AuthError): string {
  const message = error.message.toLowerCase();

  if (message.includes("invalid login credentials")) return "Email or password is incorrect.";
  if (message.includes("email not confirmed")) return "Please confirm your email before logging in.";
  if (message.includes("user already registered")) return "An account with this email already exists.";
  if (message.includes("password should be at least")) return "Password must be at least 6 characters.";
  if (message.includes("unable to validate email")) return "Please enter a valid email address.";
  if (message.includes("network") || message.includes("fetch")) return "Can't reach the server. Check your connection.";

  return error.message;
}

// Sign up
export async function signUpWithEmail(
  email: string,
  password: string,
  fullName: string
): Promise<AuthResult> {
  const { data, error } = await supabase.auth.signUp({
    email: email.trim().toLowerCase(),
    password,
    // full_name is copied into public.profiles by the handle_new_user database trigger
    options: { data: { full_name: fullName.trim() } },
  });

  if (error) return { error: toReadableMessage(error) };

  // If email confirmation is on in Supabase, no session is returned until the user confirms.
  return { error: null, needsEmailConfirmation: data.session === null };
}

// Sign in
export async function signInWithEmail(email: string, password: string): Promise<AuthResult> {
  const { error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });

  return { error: error ? toReadableMessage(error) : null };
}

// Sign out
export async function signOut(): Promise<AuthResult> {
  const { error } = await supabase.auth.signOut();
  return { error: error ? toReadableMessage(error) : null };
}
