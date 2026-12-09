// create new group screen (1.7)
// for now it only has the group name, since the groups table has no type, dates or budget columns
// the back arrow and "New group" title come from the header in the root layout

import { ErrorBanner } from "@/components/ErrorBanner";
import { PrimaryButton } from "@/components/PrimaryButton";
import { TextField } from "@/components/TextField";
import { spacing, useTheme, type ThemeColors } from "@/constants/theme";
import { createGroup } from "@/services/groups";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function CreateGroupScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  // rebuild the styles only when the colours change (light/dark switch)
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function handleCreate() {
    setIsLoading(true);
    setError(null);

    const result = await createGroup(name);

    setIsLoading(false);

    if (result.error || !result.data) {
      setError(result.error);
      return;
    }

    // swap the form for the new group, then open its invite screen on top (1.8)
    // so done or back on the invite screen lands on the group, not the form
    router.replace(`/groups/${result.data.id}`);
    router.push({
      pathname: "/invite/[id]",
      params: { id: String(result.data.id) },
    });
  }

  return (
    // the header already covers the top, so only pad the bottom
    <SafeAreaView style={styles.screen} edges={["bottom"]}>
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
      paddingTop: spacing.xl,
      paddingBottom: spacing.xl,
    },
    spacer: {
      flex: 1,
    },
  });
}
