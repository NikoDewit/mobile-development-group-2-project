// one group card on the groups list (1.6): initials badge, name, member count and member avatars
// spent total and balance status get added once the expenses and balances code exists

import { MemberAvatars } from "@/components/MemberAvatars";
import {
    radius,
    spacing,
    typography,
    useTheme,
    type ThemeColors,
} from "@/constants/theme";
import type { Group } from "@/services/groups";
import { useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

// turns "Banff Trip" into "BT" for the badge
function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");
}

type GroupCardProps = {
  group: Group;
  onPress: () => void;
};

export function GroupCard({ group, onPress }: GroupCardProps) {
  const { colors } = useTheme();
  // rebuild the styles only when the colours change (light/dark switch)
  const styles = useMemo(() => createStyles(colors), [colors]);

  const memberCount = group.group_members.length;

  return (
    <Pressable onPress={onPress} style={styles.card}>
      {/* top row: initials badge, name and member count */}
      <View style={styles.topRow}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{getInitials(group.name)}</Text>
        </View>
        <View style={styles.info}>
          <Text style={styles.name}>{group.name}</Text>
          <Text style={styles.subtitle}>
            {memberCount} {memberCount === 1 ? "member" : "members"}
          </Text>
        </View>
      </View>

      {/* one circle per member */}
      <View style={styles.avatars}>
        <MemberAvatars members={group.group_members} />
      </View>
    </Pressable>
  );
}

// styles live in a function so they can use the current light or dark colours
function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    card: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.card,
      padding: spacing.card,
      marginBottom: spacing.lg,
    },
    topRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.md,
    },
    badge: {
      width: 44,
      height: 44,
      borderRadius: radius.button,
      backgroundColor: colors.primaryTint,
      alignItems: "center",
      justifyContent: "center",
    },
    badgeText: {
      ...typography.heading,
      color: colors.primary,
    },
    info: {
      flex: 1,
    },
    name: {
      ...typography.heading,
      color: colors.text,
    },
    subtitle: {
      ...typography.caption,
      color: colors.textMuted,
      marginTop: 2,
    },
    // space between the top row and the avatars
    avatars: {
      marginTop: spacing.md,
    },
  });
}
