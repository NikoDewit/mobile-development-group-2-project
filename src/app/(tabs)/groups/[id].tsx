/*
 * Author: Douglas Dickens
 * Date: 2026-12-08
 *
 * Placeholder for group details (screen 1.10), opened from the groups list
 * It takes the id from the URL, for example /groups/abc123
 * shows the id read with useLocalSearchParams, which proves it is passed through.
 *
 * Lets group details be tested before the real screen exists.
 * Caelan will replace it with the real screen.
 */

import PlaceholderScreen from "@/components/Placeholder";
import { useLocalSearchParams } from "expo-router";

// Screen
export default function GroupDetailsScreen() {
  // id from the URL
  const { id } = useLocalSearchParams<{ id: string }>();

  return <PlaceholderScreen title="Group details" note={`Screen 1.10, id: ${id}`} />;
}
