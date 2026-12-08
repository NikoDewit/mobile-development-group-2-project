// groups list screen (1.6): every group i'm in, a + button to create one, and a join button
// shows the empty state from 1.4 when i'm not in any groups yet

import { ErrorBanner } from "@/components/ErrorBanner";
import { GroupCard } from "@/components/GroupCard";
import { PrimaryButton } from "@/components/PrimaryButton";
import {
  radius,
  sizes,
  spacing,
  typography,
  useTheme,
  type ThemeColors,
} from "@/constants/theme";
import { getMyGroups, type Group } from "@/services/groups";
import { Ionicons } from "@expo/vector-icons";
import { Stack, useFocusEffect, useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function GroupsScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  // rebuild the styles only when the colours change (light/dark switch)
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [groups, setGroups] = useState<Group[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // reloads every time this screen comes back into view
  // so a group you just created or joined shows up right away
  useFocusEffect(
    useCallback(() => {
      async function loadGroups() {
        setIsLoading(true);
        const result = await getMyGroups();
        setIsLoading(false);

        if (result.error) {
          setError(result.error);
          return;
        }
        setError(null);
        setGroups(result.data ?? []);
      }

      loadGroups();
    }, []),
  );

  // the button that takes you to join a group, used in both the list and the empty state
  const joinButton = (
    <Pressable
      style={styles.joinButton}
      onPress={() => router.push("/join-group")}
    >
      <Text style={styles.joinText}>Join with invite code</Text>
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      {/* hide the stack header here, this screen has its own big title and + button like the design */}
      <Stack.Screen options={{ headerShown: false }} />

      {/* header: title and the + button that opens create group (1.7) */}
      <View style={styles.header}>
        <Text style={styles.title}>Groups</Text>
        <Pressable
          style={styles.addButton}
          onPress={() => router.push("/create-group")}
          hitSlop={8}
        >
          <Ionicons name="add" size={sizes.icon} color={colors.onPrimary} />
        </Pressable>
      </View>

      {error && <ErrorBanner message={error} />}

      {isLoading ? (
        // spinner while the groups load
        <ActivityIndicator color={colors.primary} style={styles.loading} />
      ) : groups.length === 0 ? (
        // empty state, matches 1.4
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>No groups yet</Text>
          <Text style={styles.emptyText}>
            Create a group for a trip, a home or a night out, then add expenses
            and PotLuck works out who owes what.
          </Text>
          <PrimaryButton
            title="Create your first group"
            onPress={() => router.push("/create-group")}
          />
          {joinButton}
        </View>
      ) : (
        // one card per group, tapping a card opens its details (1.10)
        <FlatList
          data={groups}
          keyExtractor={(group) => String(group.id)}
          renderItem={({ item }) => (
            <GroupCard
              group={item}
              onPress={() => router.push(`/groups/${item.id}`)}
            />
          )}
          ListFooterComponent={joinButton}
        />
      )}
    </SafeAreaView>
  );
}

// styles live in a function so they can use the current light or dark colours
function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
      paddingHorizontal: spacing.screen,
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginTop: spacing.xl,
      marginBottom: spacing.xl,
    },
    title: {
      ...typography.display,
      color: colors.text,
    },
    addButton: {
      width: sizes.minTouchTarget,
      height: sizes.minTouchTarget,
      borderRadius: radius.chip,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
    },
    loading: {
      marginTop: spacing.xxl,
    },
    emptyCard: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.card,
      padding: spacing.xl,
      gap: spacing.md,
    },
    emptyTitle: {
      ...typography.heading,
      color: colors.text,
      textAlign: "center",
    },
    emptyText: {
      ...typography.body,
      color: colors.textMuted,
      textAlign: "center",
      marginBottom: spacing.sm,
    },
    joinButton: {
      height: sizes.buttonHeight,
      borderWidth: 1,
      borderStyle: "dashed",
      borderColor: colors.border,
      borderRadius: radius.button,
      alignItems: "center",
      justifyContent: "center",
    },
    joinText: {
      ...typography.label,
      color: colors.primary,
    },
  });
}
