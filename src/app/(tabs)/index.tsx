/*
 * Author: Douglas Dickens
 * Date: 2026-12-08
 *
 * Placeholder for the Home tab (screen 1.4) until Daniel builds the real screen
 * It takes no props, Expo Router shows it when the Home tab is selected (it is the "/" route)
 * shows the shared Placeholder with this screen's name.
 *
 * Lets the Home tab be clicked through and tested before the real screen exists.
 * Daniel will replace it with the real screen.
 */

import PlaceholderScreen from "@/components/Placeholder";

// Screen
export default function HomeScreen() {
  return <PlaceholderScreen title="Home" note="Screen 1.4, owned by Daniel" />;
}
