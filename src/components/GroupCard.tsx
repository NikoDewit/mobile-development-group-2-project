// one group card on the groups list (1.6): initials badge, name, member count and member avatars
// spent total and balance status get added once the expenses and balances code exists
// TODO: switch colours, font and spacing to doug's theme.ts once it's pushed
// TODO: swap the avatar circles for doug's Avatar component once it's pushed

import { colors } from "@/constants/colors";
import type { Group } from "@/services/groups";
import { Pressable, StyleSheet, Text, View } from "react-native";

// avatar colours from the figma, picked in order so each member looks different
const AVATAR_COLORS = [
  "#3B6FD4",
  "#B4532A",
  "#6B4FD8",
  "#1F8A8A",
  "#A86E0A",
  "#C0397F",
];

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
  const memberCount = group.group_members.length;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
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

      {/* overlapping circles, one per member, showing their first initial */}
      <View style={styles.avatars}>
        {group.group_members.map((member, index) => (
          <View
            key={member.user_id}
            style={[
              styles.avatar,
              { backgroundColor: AVATAR_COLORS[index % AVATAR_COLORS.length] },
              // every avatar after the first slides left so they overlap
              index > 0 && styles.avatarOverlap,
            ]}
          >
            <Text style={styles.avatarText}>
              {member.profiles?.full_name?.[0]?.toUpperCase() ?? "?"}
            </Text>
          </View>
        ))}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  cardPressed: {
    opacity: 0.8,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  badge: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.primaryTint,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.primary,
  },
  info: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
  },
  subtitle: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  avatars: {
    flexDirection: "row",
    marginTop: 14,
  },
  avatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarOverlap: {
    marginLeft: -8,
  },
  avatarText: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.onPrimary,
  },
});
