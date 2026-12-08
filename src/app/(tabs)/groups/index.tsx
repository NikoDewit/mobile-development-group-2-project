/*
 * Author: Douglas Dickens
 * Date: 2026-12-08
 *
 * Placeholder for the groups list (screen 1.6) until Caelan builds the real screen
 * It takes no props, Expo Router shows it when the Groups tab is selected
 * shows the shared Placeholder with this screen's name.
 *
 * Lets the groups list be clicked through and tested before the real screen exists.
 * Caelan will replace it with the real screen.
 */

import PlaceholderScreen from "@/components/Placeholder";

// Screen
export default function GroupsScreen() {
  return <PlaceholderScreen title="Groups" note="Screen 1.6, owned by Caelan" />;
}
