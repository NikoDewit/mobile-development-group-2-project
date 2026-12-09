/*
 * File: ConfirmDeleteDialog.tsx
 * Author: Niko
 *
 * The "Delete this expense?" box that appears over the screen (Figma 2.8).
 * Props: visible, title, message (what is removed), isDeleting (shows a spinner and blocks taps),
 * onCancel (Cancel, the Android back button, or a tap outside the box) and onConfirm (Delete).
 * It dims the screen behind it and centres a card with a trash icon and the two buttons.
 * Colours, text styles and buttons come from theme.ts and components/.
 */

import { Button } from "@/components/Button";
import { useTheme } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

// Types
type ConfirmDeleteDialogProps = {
  visible: boolean;
  title: string;
  message: string;
  isDeleting?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

// Component
export function ConfirmDeleteDialog({
  visible,
  title,
  message,
  isDeleting = false,
  onCancel,
  onConfirm,
}: ConfirmDeleteDialogProps) {
  const { colors, typography, spacing, radius } = useTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={isDeleting ? undefined : onCancel}
    >
      {/* Tapping the dimmed area cancels, unless a delete is in progress */}
      <Pressable
        accessibilityLabel="Close dialog"
        disabled={isDeleting}
        onPress={onCancel}
        style={[styles.overlay, { padding: spacing.screen }]}
      >
        {/* This inner Pressable stops taps on the card from reaching the overlay */}
        <Pressable
          accessibilityViewIsModal
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              borderRadius: radius.card,
              padding: spacing.xl,
              gap: spacing.md,
            },
          ]}
        >
          <View
            style={[styles.iconCircle, { backgroundColor: colors.dangerTint }]}
          >
            <Ionicons name="trash-outline" size={24} color={colors.danger} />
          </View>
          <Text style={[typography.heading, { color: colors.text }]}>
            {title}
          </Text>
          <Text
            style={[
              typography.body,
              styles.message,
              { color: colors.textMuted },
            ]}
          >
            {message}
          </Text>
          <View style={[styles.buttons, { gap: spacing.md }]}>
            <Button
              title="Cancel"
              variant="secondary"
              disabled={isDeleting}
              onPress={onCancel}
              style={styles.button}
            />
            <Button
              title="Delete"
              variant="danger"
              isLoading={isDeleting}
              onPress={onConfirm}
              style={styles.button}
            />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

// Static styles
const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  card: { width: "100%", maxWidth: 360, alignItems: "center" },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  message: { textAlign: "center" },
  buttons: { flexDirection: "row", alignSelf: "stretch", marginTop: 8 },
  button: { flex: 1 },
});
