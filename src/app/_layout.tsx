/*
 * Author: Daniel Carpintero
 * Date: 2026-12-08
 *
 * Root layout, wraps the app in AuthProvider and acts as the session guard.
 * Logged out users get sent to the login screens, logged in users get sent into the app.
 */

import { renderHeaderBack } from "@/components/BackButton";
import { useTheme } from "@/constants/theme";
import { AuthProvider, useAuth } from "@/providers/AuthProvider";
import { Stack, useRouter, useSegments } from "expo-router";
import { useEffect } from "react";

// this has to be its own component because useAuth only works inside AuthProvider
function RootNavigator() {
  const { session, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  // Theme tokens for headers on screens (added by doug)
  const theme = useTheme();

  useEffect(() => {
    // wait until we know if there's a saved login
    if (isLoading) return;

    // segments[0] is the first folder of the current screen, like "(auth)"
    const inAuthScreens = segments[0] === "(auth)";

    if (!session && !inAuthScreens) {
      // not logged in and trying to see the app, send them to login
      router.replace("/login");
    } else if (session && inAuthScreens) {
      // logged in but still on login or sign up, send them into the app
      router.replace("/");
    }
  }, [session, isLoading, segments]);

  // Screens: tabs, auth, and the screens that open on top of the tabs (added by Doug)
  // Headers are off by default; screens that need a back button turn theirs on
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        headerStyle: { backgroundColor: theme.colors.background },
        headerTintColor: theme.colors.text,
        headerShadowVisible: false,
        // shared back arrow instead of the platform default
        headerLeft: renderHeaderBack,
        contentStyle: { backgroundColor: theme.colors.background },
      }}
    >
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="(auth)" />

      <Stack.Screen
        name="create-group"
        options={{ headerShown: true, title: "New group" }}
      />

      {/* join a group (1.9), opens on top of the tabs like create group */}
      <Stack.Screen
        name="join-group"
        options={{ headerShown: true, title: "Join a group" }}
      />

      <Stack.Screen
        name="expenses"
        options={{ headerShown: true, title: "Expense history" }}
      />

      <Stack.Screen
        name="balance/[userId]"
        options={{
          headerShown: true,
          title: "Balance",
          headerBackTitle: "Balances",
        }}
      />

      <Stack.Screen
        name="settle-up"
        options={{ headerShown: true, title: "Settle up" }}
      />
      {/* budget detail (4.2), the title gets set to the group's name on the screen itself */}
      <Stack.Screen
        name="budget/[groupId]"
        options={{ headerShown: true, title: "Budget" }}
      />
      {/* set or edit budget (4.3), the title gets set on the screen (Set budget / Edit budget) */}
      <Stack.Screen
        name="budget/edit"
        options={{ headerShown: true, title: "Budget" }}
      />
      {/* invite screen (1.8), the title gets set to the group's name on the screen itself */}
      <Stack.Screen
        name="invite/[id]"
        options={{ headerShown: true, title: "Invite" }}
      />

      <Stack.Screen
        name="etransfer"
        options={{ headerShown: true, title: "E-transfer" }}
      />

      <Stack.Screen
        name="payment-status"
        options={{ headerShown: true, title: "Payment status" }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootNavigator />
    </AuthProvider>
  );
}
