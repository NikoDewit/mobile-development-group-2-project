// row of overlapping member circles, each drawn with doug's Avatar component
// used on the group card (1.6) and group details (1.10)

import { Avatar } from "@/components/Avatar";
import { useTheme } from "@/constants/theme";
import type { GroupMember } from "@/services/groups";
import { StyleSheet, View } from "react-native";

// small circles so a few fit in a row on the card
const AVATAR_SIZE = 28;

type MemberAvatarsProps = {
  members: GroupMember[];
};

export function MemberAvatars({ members }: MemberAvatarsProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.row}>
      {members.map((member, index) => (
        <View
          key={member.user_id}
          style={[
            styles.ring,
            // the ring matches the card behind it so overlapping circles look separated
            { borderColor: colors.surface },
            // every avatar after the first slides left so they overlap
            index > 0 && styles.overlap,
          ]}
        >
          <Avatar
            name={member.profiles?.full_name ?? ""}
            colorIndex={index}
            size={AVATAR_SIZE}
          />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
  },
  ring: {
    borderWidth: 2,
    borderRadius: AVATAR_SIZE,
  },
  overlap: {
    marginLeft: -8,
  },
});
