// join a group screen (1.9): type an invite code and join
// joins straight away without the preview card, since you can't see a group until you're in it

import { PrimaryButton } from "@/components/PrimaryButton";
import { TextField } from "@/components/TextField";
import {
    radius,
    sizes,
    spacing,
    typography,
    useTheme,
    type ThemeColors,
} from "@/constants/theme";
import { joinGroupByCode } from "@/services/groups";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function JoinGroupScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  // rebuild the styles only when the colours change (light/dark switch)
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [code, setCode] = useState("");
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

  // keeps the code uppercase as you type, like the design notes say
  function handleCodeChange(text: string) {
    setCode(text.toUpperCase());
    setError(null);
  }

  async function handleJoin() {
    setIsLoading(true);
    setError(null);

    const result = await joinGroupByCode(code);

    setIsLoading(false);

    if (result.error || !result.data) {
      // "Code not found." shows under the box with a red border
      setError(result.error);
      return;
    }

    // replace this screen with the group so back doesn't return here
    // if you were already a member it just opens the group
    router.replace(`/groups/${result.data.id}`);
  }

  return (
    <SafeAreaView style={styles.screen}>
      {/* header: back arrow and title */}
      <View style={styles.header}>
        <Pressable onPress={goBack} hitSlop={12}>
          <Ionicons name="chevron-back" size={sizes.icon} color={colors.text} />
        </Pressable>
        <Text style={styles.title}>Join a group</Text>
      </View>

      <TextField
        label="Invite code"
        value={code}
        onChangeText={handleCodeChange}
        placeholder="BANFF7"
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={6}
        style={styles.codeInput}
        errorText={error ?? undefined}
      />

      {/* info note from the design about which expenses you share */}
      <View style={styles.infoNote}>
        <Ionicons
          name="information-circle-outline"
          size={18}
          color={colors.primary}
        />
        <Text style={styles.infoText}>
          You'll only share expenses added after you join. Earlier expenses stay
          split between the current members.
        </Text>
      </View>

      {/* pushes the buttons to the bottom of the screen like the design */}
      <View style={styles.spacer} />

      <PrimaryButton
        title="Join group"
        onPress={handleJoin}
        isLoading={isLoading}
        disabled={!code.trim()}
      />

      {/* not now just goes back */}
      <Pressable onPress={goBack} style={styles.notNow} hitSlop={8}>
        <Text style={styles.notNowText}>Not now</Text>
      </Pressable>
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
    // big spaced-out letters for the code, like the design
    codeInput: {
      ...typography.heading,
      letterSpacing: 4,
    },
    infoNote: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: spacing.sm,
      backgroundColor: colors.primaryTint,
      borderRadius: radius.input,
      padding: spacing.md,
    },
    infoText: {
      ...typography.caption,
      flex: 1,
      color: colors.primaryPressed,
    },
    spacer: {
      flex: 1,
    },
    notNow: {
      alignItems: "center",
      marginTop: spacing.lg,
    },
    notNowText: {
      ...typography.label,
      color: colors.primary,
    },
  });
}
