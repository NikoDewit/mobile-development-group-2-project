// group details screen (1.10): the group's name in the header with an invite link, plus its members
// the balance card, budget banner and expenses list get added here by daniel, doug and niko

import { ErrorBanner } from "@/components/ErrorBanner";
import { MemberAvatars } from "@/components/MemberAvatars";
import { GroupExpensesSection } from "@/components/expenses/GroupExpensesSection";
import {
  spacing,
  typography,
  useTheme,
  type ThemeColors,
} from "@/constants/theme";
import { getGroup, type Group } from "@/services/groups";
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

export default function GroupDetailsScreen() {
  // the group's id comes from the address, like /groups/12
  const { id, from } = useLocalSearchParams<{
    id: string;
    from?: string;
  }>();
  const router = useRouter();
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
      {/* group name in doug's header, plus an "Invite" link on the right that opens 1.8 */}
      <Stack.Screen
        options={{
          title: group?.name ?? "Group",
          headerLeft: () => (
            <Pressable
              onPress={() => {
                if (from === "home") {
                  router.replace("/(tabs)");
                } else {
                  router.back();
                }
              }}
              hitSlop={12}
              style={{ marginRight: 12 }}
            >
              <Text
                style={{
                  color: "#000000",
                  fontSize: 16,
                  fontWeight: "600",
                }}
              >
                ‹ Back
              </Text>
            </Pressable>
          ),
          headerRight: () =>
            group ? (
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: "/invite/[id]",
                    params: { id: String(group.id) },
                  })
                }
                hitSlop={8}
              >
                <Text style={styles.inviteLink}>Invite</Text>
              </Pressable>
            ) : null,
        }}
      />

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
          {/* niko: expenses list and Add expense button */}
          <GroupExpensesSection
            groupId={group.id}
            members={group.group_members.map((m) => ({
              id: m.user_id,
              name: m.profiles?.full_name?.trim() || "Member",
            }))}
          />
          {/* daniel: the balances tab goes here */}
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
    inviteLink: {
      ...typography.label,
      color: "#000000",
      fontWeight: "600",
    },
  });
}
