/*
 * Author: Douglas Dickens
 * Date: 2026-12-08
 *
 * Placeholder for the balance with one person (screen 3.2), opened from the Balances tab
 * It takes the userId from the URL, for example /balance/abc123
 * shows the userId read with useLocalSearchParams, which proves it is passed through.
 *
 * Lets the balance with one person be tested before the real screen exists.
 * Daniel will replace it with the real screen.
 */

import PlaceholderScreen from "@/components/Placeholder";
import { useLocalSearchParams } from "expo-router";

// Screen
export default function BalanceWithPersonScreen() {
  // userId from the URL
  const { userId } = useLocalSearchParams<{ userId: string }>();

  return <PlaceholderScreen title="Balance" note={`Screen 3.2, userId: ${userId}`} />;
}
