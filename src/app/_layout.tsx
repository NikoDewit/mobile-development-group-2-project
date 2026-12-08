// root layout, wraps the app in AuthProvider and acts as the session guard
// logged out users get sent to the login screens, logged in users get sent into the app

import { AuthProvider, useAuth } from "@/providers/AuthProvider";
import { Stack, useRouter, useSegments } from "expo-router";
import { useEffect } from "react";

// this has to be its own component because useAuth only works inside AuthProvider
function RootNavigator() {
  const { session, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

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

  return <Stack screenOptions={{ headerShown: false }} />;
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootNavigator />
    </AuthProvider>
  );
}
