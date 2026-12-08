// create new group screen (1.7)
// for now it only has the group name, since the groups table has no type, dates or budget columns

import { ErrorBanner } from "@/components/ErrorBanner";
import { PrimaryButton } from "@/components/PrimaryButton";
import { TextField } from "@/components/TextField";
import {
    sizes,
    spacing,
    typography,
    useTheme,
    type ThemeColors,
} from "@/constants/theme";
import { createGroup } from "@/services/groups";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function CreateGroupScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  // rebuild the styles only when the colours change (light/dark switch)
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // go back, or to the groups list if there's nothing to go back to
  function goBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/groups");
    }
  }

  async function handleCreate() {
    setIsLoading(true);
    setError(null);

    const result = await createGroup(name);

    setIsLoading(false);

    if (result.error || !result.data) {
      setError(result.error);
      return;
    }

    // replace this screen with the new group so back doesn't return to the form
    // TODO: go to the invite screen (1.8) instead once it's built
    router.replace(`/groups/${result.data.id}`);
  }

  return (
    <SafeAreaView style={styles.screen}>
      {/* header: back arrow and title */}
      <View style={styles.header}>
        <Pressable onPress={goBack} hitSlop={12}>
          <Ionicons name="chevron-back" size={sizes.icon} color={colors.text} />
        </Pressable>
        <Text style={styles.title}>New group</Text>
      </View>

      {error && <ErrorBanner message={error} />}

      <TextField
        label="Group name"
        value={name}
        onChangeText={setName}
        placeholder="Banff Trip"
        autoCapitalize="words"
        maxLength={60}
      />

      {/* pushes the button to the bottom of the screen like the design */}
      <View style={styles.spacer} />

      {/* turned off until there's a name, like the design notes say */}
      <PrimaryButton
        title="Create group"
        onPress={handleCreate}
        isLoading={isLoading}
        disabled={!name.trim()}
      />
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
      paddingBottom: spacing.xl,
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.md,
      marginTop: spacing.lg,
      marginBottom: spacing.xl,
    },
    title: {
      ...typography.heading,
      color: colors.text,
    },
    spacer: {
      flex: 1,
    },
  });
}
