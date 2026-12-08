/*
 * Author: Douglas Dickens
 * Date: 2026-12-08
 *
 * The bottom tab bar in which logged-in users see the following tabs: Home, Groups, Budget, Balances and Profile
 * It takes no props, Expo Router renders it around every screen in the (tabs) folder
 * shows each tab as an icon only, using the Ionicons from the Figma design standards, coloured from theme.ts.
 *
 * The active tab is primary blue with a filled icon; the others use the text colour and outline icons.
 * Groups has its own stack inside it (groups/_layout.tsx), so its header comes from there.
 */

import { useTheme } from "@/constants/theme";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Tabs } from "expo-router";

// Tab bar
export default function TabLayout() {
  // Theme tokens (switches with light and dark mode)
  const { colors, sizes } = useTheme();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.text,
        tabBarShowLabel: false,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        headerShadowVisible: false,
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ focused }) => <Ionicons name={focused ? "home" : "home-outline"} size={sizes.icon} color={focused ? colors.primary : colors.text} />,
        }}
      />
      <Tabs.Screen
        name="groups"
        options={{
          title: "Groups",
          headerShown: false,
          tabBarIcon: ({ focused }) => <Ionicons name={focused ? "people" : "people-outline"} size={sizes.icon} color={focused ? colors.primary : colors.text} />,
        }}
      />
      <Tabs.Screen
        name="budget"
        options={{
          title: "Budget",
          tabBarIcon: ({ focused }) => <Ionicons name={focused ? "pie-chart" : "pie-chart-outline"} size={sizes.icon} color={focused ? colors.primary : colors.text} />,
        }}
      />
      <Tabs.Screen
        name="balances"
        options={{
          title: "Balances",
          tabBarIcon: ({ focused }) => <Ionicons name={focused ? "swap-horizontal" : "swap-horizontal-outline"} size={sizes.icon} color={focused ? colors.primary : colors.text} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ focused }) => <Ionicons name={focused ? "person-circle" : "person-circle-outline"} size={sizes.icon} color={focused ? colors.primary : colors.text} />,
        }}
      />
    </Tabs>
  );
}