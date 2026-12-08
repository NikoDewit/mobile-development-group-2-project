// group details screen (1.10): the group's name in the header, plus its members
// the balance card, budget banner and expenses list get added here by daniel, doug and niko
// TODO: add the "Invite" link in the header once the invite screen (1.8) is built

import { ErrorBanner } from "@/components/ErrorBanner";
import { MemberAvatars } from "@/components/MemberAvatars";
import {
  spacing,
  typography,
  useTheme,
  type ThemeColors,
} from "@/constants/theme";
import { getGroup, type Group } from "@/services/groups";
import { Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

export default function GroupDetailsScreen() {
  // the group's id comes from the address, like /groups/12
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  // rebuild the styles only when the colours change (light/dark switch)
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [group, setGroup] = useState<Group | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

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

  // first names only, like "Alex, Priya, Marcus" in the design
  const memberNames = group?.group_members
    .map((member) => member.profiles?.full_name?.split(" ")[0] ?? "Someone")
    .join(", ");

  return (
    <View style={styles.screen}>
      {/* puts the group's name in doug's header once it loads */}
      <Stack.Screen options={{ title: group?.name ?? "Group" }} />

      {isLoading ? (
        <ActivityIndicator color={colors.primary} style={styles.loading} />
      ) : error || !group ? (
        <View style={styles.content}>
          <ErrorBanner message={error ?? "Couldn't load this group."} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          {/* members row: avatars and first names */}
          <View style={styles.membersRow}>
            <MemberAvatars members={group.group_members} />
            <Text style={styles.memberNames} numberOfLines={1}>
              {memberNames}
            </Text>
          </View>

          {/* daniel: balance card + settle up goes here */}
          {/* doug: budget banner goes here */}
          {/* niko and daniel: expenses / balances tabs and the expense list go here */}
        </ScrollView>
      )}
    </View>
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
      gap: spacing.lg,
    },
    membersRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.sm,
    },
    memberNames: {
      ...typography.caption,
      flex: 1,
      color: colors.textMuted,
    },
  });
}
