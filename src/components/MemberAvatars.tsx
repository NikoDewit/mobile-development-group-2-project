// row of overlapping member circles with each person's first initial
// used on the group card (1.6) and group details (1.10)
// TODO: draw each circle with doug's Avatar component once it's pushed

import {
    avatarColors,
    typography,
    useTheme,
    type ThemeColors,
} from "@/constants/theme";
import type { GroupMember } from "@/services/groups";
import { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";

type MemberAvatarsProps = {
  members: GroupMember[];
};

export function MemberAvatars({ members }: MemberAvatarsProps) {
  const { colors } = useTheme();
  // rebuild the styles only when the colours change (light/dark switch)
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={styles.row}>
      {members.map((member, index) => (
        <View
          key={member.user_id}
          style={[
            styles.avatar,
            // each member gets the next colour, in the order they're in the group
            { backgroundColor: avatarColors[index % avatarColors.length] },
            // every avatar after the first slides left so they overlap
            index > 0 && styles.overlap,
          ]}
        >
          <Text style={styles.initial}>
            {member.profiles?.full_name?.[0]?.toUpperCase() ?? "?"}
          </Text>
        </View>
      ))}
    </View>
  );
}

// styles live in a function so they can use the current light or dark colours
function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    row: {
      flexDirection: "row",
    },
    avatar: {
      width: 28,
      height: 28,
      borderRadius: 14,
      borderWidth: 2,
      // the border matches the card behind it so the circles look separated
      borderColor: colors.surface,
      alignItems: "center",
      justifyContent: "center",
    },
    overlap: {
      marginLeft: -8,
    },
    initial: {
      ...typography.caption,
      // white initials in both light and dark mode, per theme.ts
      color: "#FFFFFF",
    },
  });
}
