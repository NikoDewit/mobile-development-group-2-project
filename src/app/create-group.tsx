/*
 * Author: Douglas Dickens
 * Date: 2026-12-08
 *
 * Placeholder for the create group form (screen 1.7) until Caelan builds the real screen
 * It takes no props, Expo Router shows it on top of the tabs when someone creates a group
 * shows the shared Placeholder with this screen's name.
 *
 * Lets the create group form be clicked through and tested before the real screen exists.
 * Caelan will replace it with the real screen.
 */

import PlaceholderScreen from "@/components/Placeholder";

// Screen
export default function CreateGroupScreen() {
  return <PlaceholderScreen title="New group" note="Screen 1.7, owned by Caelan" />;
}
