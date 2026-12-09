/*
 * File: BackButton.tsx
 * Author: Douglas Dickens
 * Date: 2026-12-08
 *
 * The shared back arrow for every stack screen in PotLuck, every os all show the same chevron.
 * Props: onPress (optional, replaces the normal go back), fallbackHref (where to go when there is no screen
 * to go back to, like after a refresh on the web preview), accessibilityLabel and style (extra layout).
 * On tap it calls router.back() when it can, otherwise it replaces the screen with fallbackHref (home by default).
 * It renders a 44 px square Pressable with an Ionicons chevron that follows light and dark mode and fades while pressed.
 * renderHeaderBack is a small helper for a Stack's headerLeft option, so layouts only show the arrow when there is history.
 */

import { sizes, useTheme } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, type Href } from "expo-router";
import {
  Pressable,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from "react-native";

// Types
type BackButtonProps = {
  onPress?: () => void;
  fallbackHref?: Href;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

// Component
export function BackButton({
  onPress,
  fallbackHref = "/",
  accessibilityLabel = "Go back",
  style,
}: BackButtonProps) {
  const router = useRouter();
  const { colors } = useTheme();

  // go back if there is a screen behind this one, otherwise open the fallback screen
  function handlePress() {
    if (onPress) {
      onPress();
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(fallbackHref);
    }
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={handlePress}
      hitSlop={8}
      style={({ pressed }) => [
        styles.button,
        pressed && styles.pressed,
        style,
      ]}
    >
      <Ionicons name="chevron-back" size={sizes.icon} color={colors.text} />
    </Pressable>
  );
}

// Header helper
// use as headerLeft in a Stack's screenOptions; the first screen of a stack gets no arrow
export function renderHeaderBack({ canGoBack }: { canGoBack?: boolean }) {
  return canGoBack ? <BackButton /> : null;
}

// Styles
const styles = StyleSheet.create({
  button: {
    width: sizes.minTouchTarget,
    height: sizes.minTouchTarget,
    // keeps the chevron lined up with the screen's left padding instead of centred in the box
    alignItems: "flex-start",
    justifyContent: "center",
  },
  pressed: {
    opacity: 0.5,
  },
});
