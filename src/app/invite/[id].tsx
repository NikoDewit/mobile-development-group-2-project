// invite screen (1.8): the group's invite code with a copy button, plus who's in the group
// invite by email isn't built, since there's no invites table or email sending
// TODO: draw the member circles with doug's Avatar component once it's pushed

import { ErrorBanner } from "@/components/ErrorBanner";
import { PrimaryButton } from "@/components/PrimaryButton";
import {
    avatarColors,
    radius,
    spacing,
    typography,
    useTheme,
    type ThemeColors,
} from "@/constants/theme";
import { useAuth } from "@/providers/AuthProvider";
import { getGroup, type Group } from "@/services/groups";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
    ActivityIndicator,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function InviteScreen() {
  // the group's id comes from the address, like /invite/12
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { colors } = useTheme();
  // rebuild the styles only when the colours change (light/dark switch)
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [group, setGroup] = useState<Group | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showCopied, setShowCopied] = useState(false);

  // load the group whenever the id changes
  useEffect(() => {
    async function loadGroup() {
      setIsLoading(true);
      const result = await getGroup(Number(id));
      setIsLoading(false);

      if (result.error || !result.data) {
        setError(result.error);
        return;
      }
      setError(null);
      setGroup(result.data);
    }

    loadGroup();
  }, [id]);

  // copies the code and shows the "Copied" toast for 2 seconds
  async function handleCopy() {
    if (!group) return;
    await Clipboard.setStringAsync(group.invite_code);
    setShowCopied(true);
    setTimeout(() => setShowCopied(false), 2000);
  }

  // done goes back to group details, or opens it if there's nothing to go back to
  function handleDone() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(`/groups/${id}`);
    }
  }

  return (
    <SafeAreaView style={styles.screen} edges={["bottom"]}>
      {/* puts "Invite to <group name>" in the header once it loads */}
      <Stack.Screen
        options={{ title: group ? `Invite to ${group.name}` : "Invite" }}
      />

      {isLoading ? (
        <ActivityIndicator color={colors.primary} style={styles.loading} />
      ) : error || !group ? (
        <ErrorBanner message={error ?? "Couldn't load this group."} />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          {/* invite code card */}
          <View style={styles.card}>
            <Text style={styles.cardLabel}>Invite code</Text>
            <View style={styles.codeRow}>
              <Text style={styles.code}>{group.invite_code}</Text>
              <Pressable style={styles.copyButton} onPress={handleCopy}>
                <Ionicons name="copy-outline" size={16} color={colors.text} />
                <Text style={styles.copyText}>Copy</Text>
              </Pressable>
            </View>
            <Text style={styles.cardHint}>
              Share the code in your group chat.
            </Text>
          </View>

          {/* members list */}
          <Text style={styles.sectionTitle}>
            Members ({group.group_members.length})
          </Text>
          {group.group_members.map((member, index) => (
            <View key={member.user_id} style={styles.memberRow}>
              {/* coloured circle with their first initial */}
              <View
                style={[
                  styles.avatar,
                  {
                    backgroundColor: avatarColors[index % avatarColors.length],
                  },
                ]}
              >
                <Text style={styles.avatarText}>
                  {member.profiles?.full_name?.[0]?.toUpperCase() ?? "?"}
                </Text>
              </View>

              {/* name, with "(you)" next to the logged in user */}
              <Text style={styles.memberName}>
                {member.profiles?.full_name ?? "Someone"}
                {member.user_id === user?.id ? " (you)" : ""}
              </Text>

              {member.role === "owner" && (
                <Text style={styles.ownerLabel}>Owner</Text>
              )}
            </View>
          ))}
        </ScrollView>
      )}

      {/* "Copied" toast, floats above the done button for 2 seconds */}
      {showCopied && (
        <View style={styles.toast}>
          <Text style={styles.toastText}>Copied</Text>
        </View>
      )}

      <View style={styles.footer}>
        <PrimaryButton title="Done" onPress={handleDone} />
      </View>
    </SafeAreaView>
  );
}

// styles live in a function so they can use the current light or dark colours
function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    loading: {
      marginTop: spacing.xxl,
    },
    content: {
      padding: spacing.screen,
      gap: spacing.md,
    },
    card: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.card,
      padding: spacing.card,
      gap: spacing.sm,
      marginBottom: spacing.md,
    },
    cardLabel: {
      ...typography.label,
      color: colors.textMuted,
    },
    codeRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    // big spaced-out letters for the code, like the design
    code: {
      ...typography.title,
      color: colors.text,
      letterSpacing: 4,
    },
    copyButton: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.xs,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.button,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
    },
    copyText: {
      ...typography.label,
      color: colors.text,
    },
    cardHint: {
      ...typography.caption,
      color: colors.textMuted,
    },
    sectionTitle: {
      ...typography.heading,
      color: colors.text,
    },
    memberRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.md,
      paddingVertical: spacing.sm,
    },
    avatar: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: "center",
      justifyContent: "center",
    },
    avatarText: {
      ...typography.label,
      // white initials in both light and dark mode, per theme.ts
      color: "#FFFFFF",
    },
    memberName: {
      ...typography.body,
      flex: 1,
      color: colors.text,
    },
    ownerLabel: {
      ...typography.caption,
      color: colors.textMuted,
    },
    toast: {
      position: "absolute",
      bottom: 100,
      alignSelf: "center",
      backgroundColor: colors.text,
      borderRadius: radius.chip,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.sm,
    },
    toastText: {
      ...typography.label,
      color: colors.background,
    },
    footer: {
      paddingHorizontal: spacing.screen,
      paddingBottom: spacing.xl,
      paddingTop: spacing.md,
    },
  });
}
