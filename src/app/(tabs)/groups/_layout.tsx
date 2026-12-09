/*
 * Author: Douglas Dickens
 * Date: 2026-12-08
 *
 * The stack inside the Groups tab, so group details opens on top of the groups list
 * It takes no props, and Expo Router uses it for every screen in (tabs)/groups
 *
 * Pressing back on group details returns to the groups list. Header and background colours come from theme.ts.
 * Caelan's real details screen can set its own title from the group's name once it loads.
 */

import { renderHeaderBack } from "@/components/BackButton";
import { useTheme } from "@/constants/theme";
import { Stack } from "expo-router";

// Groups stack
export default function GroupsLayout() {
  // Theme tokens (switches with light and dark mode)
  const { colors } = useTheme();

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        headerShadowVisible: false,
        // shared back arrow, hidden on the groups list since it is the first screen
        headerLeft: renderHeaderBack,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="index" options={{ title: "Groups" }} />
      <Stack.Screen name="[id]" options={{ title: "Group" }} />
    </Stack>
  );
}