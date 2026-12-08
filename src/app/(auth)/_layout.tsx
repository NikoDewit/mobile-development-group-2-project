// stack layout for the auth screens (login and create account)

import { Stack } from "expo-router";

// plain stack so login and create account can go back and forth
export default function AuthLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
