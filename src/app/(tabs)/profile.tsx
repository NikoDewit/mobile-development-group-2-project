/*
 * Author: Douglas Dickens
 * Date: 2026-12-08
 *
 * Placeholder for the Profile tab (screen 1.11) until Caelan builds the real screen
 * It takes no props, Expo Router shows it when the Profile tab is selected
 * shows the shared Placeholder with this screen's name.
 *
 * Lets the Profile tab be clicked through and tested before the real screen exists.
 * Caelan will replace it with the real screen.
 */

import PlaceholderScreen from "@/components/Placeholder";

// Screen
export default function ProfileScreen() {
  return <PlaceholderScreen title="Profile" note="Screen 1.11, owned by Caelan" />;
}
