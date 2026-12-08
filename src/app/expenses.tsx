/*
 * Author: Douglas Dickens
 * Date: 2026-12-08
 *
 * Placeholder for expense history (screen 2.5) until Niko builds the real screen
 * It takes no props, Expo Router shows it on top of the tabs when someone opens a group's expense history
 * shows the shared Placeholder with this screen's name.
 *
 * Lets expense history be clicked through and tested before the real screen exists.
 * Niko will replace it with the real screen.
 */

import PlaceholderScreen from "@/components/Placeholder";

// Screen
export default function ExpensesScreen() {
  return <PlaceholderScreen title="Expense history" note="Screen 2.5, owned by Niko" />;
}
