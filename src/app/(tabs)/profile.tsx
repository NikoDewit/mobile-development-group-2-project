// profile and settings screen (1.11): name, e-transfer email, appearance and log out
// notifications were removed from scope, and editing the name happens right in the card

import { Avatar } from "@/components/Avatar";
import { ErrorBanner } from "@/components/ErrorBanner";
import { PrimaryButton } from "@/components/PrimaryButton";
import { TextField } from "@/components/TextField";
import {
  radius,
  spacing,
  typography,
  useTheme,
  type ThemeColors,
} from "@/constants/theme";
import { useAuth } from "@/providers/AuthProvider";
import { signOut } from "@/services/auth";
import {
  getMyProfile,
  updateMyProfile,
  type AppearanceSetting,
  type Profile,
  type ProfileChanges,
} from "@/services/profile";
import { Tabs } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Appearance,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// the three appearance options, in the order the design shows them
const APPEARANCE_OPTIONS: { value: AppearanceSetting; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
];

// makes the whole app follow the choice, "system" hands it back to the phone's setting
function applyAppearance(choice: AppearanceSetting) {
  Appearance.setColorScheme(choice === "system" ? "unspecified" : choice);
}

export default function ProfileScreen() {
  const { user } = useAuth();
  const { colors } = useTheme();
  // rebuild the styles only when the colours change (light/dark switch)
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [profile, setProfile] = useState<Profile | null>(null);
  const [nameDraft, setNameDraft] = useState("");
  const [isEditingName, setIsEditingName] = useState(false);
  const [etransferEmail, setEtransferEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // load my profile once we know who's logged in
  useEffect(() => {
    if (!user) return;
    const userId = user.id;

    async function loadProfile() {
      setIsLoading(true);
      const result = await getMyProfile(userId);
      setIsLoading(false);

      if (result.error || !result.data) {
        setError(result.error);
        return;
      }
      setProfile(result.data);
      setNameDraft(result.data.full_name ?? "");
      setEtransferEmail(result.data.etransfer_email ?? "");
      applyAppearance(result.data.appearance);
    }

    loadProfile();
  }, [user]);

  // saves changes and updates what's on screen, returns true if it worked
  async function saveChanges(changes: ProfileChanges): Promise<boolean> {
    if (!user) return false;

    const result = await updateMyProfile(user.id, changes);
    if (result.error) {
      setError(result.error);
      return false;
    }

    setError(null);
    setProfile((current) => (current ? { ...current, ...changes } : current));
    return true;
  }

  async function handleSaveName() {
    if (!nameDraft.trim()) return;
    const saved = await saveChanges({ full_name: nameDraft.trim() });
    if (saved) setIsEditingName(false);
  }

  // puts the old name back and closes the edit box
  function handleCancelName() {
    setNameDraft(profile?.full_name ?? "");
    setIsEditingName(false);
  }

  // saves when you leave the box, an empty box clears it
  function handleSaveEtransfer() {
    saveChanges({ etransfer_email: etransferEmail.trim() || null });
  }

  // applies straight away like the design notes say, then saves it
  function handleAppearance(choice: AppearanceSetting) {
    applyAppearance(choice);
    saveChanges({ appearance: choice });
  }

  // asks first, then logs out, and the session guard sends us back to login
  function handleLogout() {
    // web can't show alert buttons, so use the browser's confirm box there
    if (Platform.OS === "web") {
      if (window.confirm("Log out of PotLuck?")) signOut();
      return;
    }

    Alert.alert("Log out?", "You'll need to log in again to see your groups.", [
      { text: "Cancel", style: "cancel" },
      { text: "Log out", style: "destructive", onPress: () => signOut() },
    ]);
  }

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      {/* hide the tab header, this screen has its own big title like the design */}
      <Tabs.Screen options={{ headerShown: false }} />

      {isLoading ? (
        <ActivityIndicator color={colors.primary} style={styles.loading} />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.title}>Profile</Text>

          {error && <ErrorBanner message={error} />}

          {/* name card */}
          <View style={styles.card}>
            {isEditingName ? (
              // editing: name box with save and cancel
              <View>
                <TextField
                  label="Name"
                  value={nameDraft}
                  onChangeText={setNameDraft}
                  autoCapitalize="words"
                />
                <PrimaryButton
                  title="Save"
                  onPress={handleSaveName}
                  disabled={!nameDraft.trim()}
                />
                <Pressable
                  onPress={handleCancelName}
                  style={styles.cancel}
                  hitSlop={8}
                >
                  <Text style={styles.cancelText}>Cancel</Text>
                </Pressable>
              </View>
            ) : (
              // normal: avatar, name, email and the edit button
              <View style={styles.nameRow}>
                <Avatar name={profile?.full_name ?? ""} size={48} />
                <View style={styles.nameInfo}>
                  <Text style={styles.name}>
                    {profile?.full_name ?? "No name"}
                  </Text>
                  <Text style={styles.email}>{profile?.email}</Text>
                </View>
                <Pressable
                  style={styles.editButton}
                  onPress={() => setIsEditingName(true)}
                >
                  <Text style={styles.editText}>Edit</Text>
                </Pressable>
              </View>
            )}
          </View>

          {/* receiving payments */}
          <Text style={styles.sectionLabel}>RECEIVING PAYMENTS</Text>
          <View style={styles.card}>
            <TextField
              label="Interac e-Transfer email"
              value={etransferEmail}
              onChangeText={setEtransferEmail}
              onEndEditing={handleSaveEtransfer}
              placeholder="alex@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              helperText="Shown to friends when they settle up with you. PotLuck never moves money."
            />
          </View>

          {/* appearance: three buttons side by side, the chosen one is highlighted */}
          <Text style={styles.sectionLabel}>APPEARANCE</Text>
          <View style={styles.segmented}>
            {APPEARANCE_OPTIONS.map((option) => {
              const isSelected = profile?.appearance === option.value;
              return (
                <Pressable
                  key={option.value}
                  style={[styles.segment, isSelected && styles.segmentSelected]}
                  onPress={() => handleAppearance(option.value)}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      isSelected && styles.segmentTextSelected,
                    ]}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* log out */}
          <Pressable style={styles.logoutButton} onPress={handleLogout}>
            <Text style={styles.logoutText}>Log out</Text>
          </Pressable>
        </ScrollView>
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
    },
    loading: {
      marginTop: spacing.xxl,
    },
    content: {
      padding: spacing.screen,
      gap: spacing.md,
    },
    title: {
      ...typography.display,
      color: colors.text,
      marginTop: spacing.lg,
      marginBottom: spacing.md,
    },
    card: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.card,
      padding: spacing.card,
    },
    nameRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.md,
    },
    nameInfo: {
      flex: 1,
    },
    name: {
      ...typography.heading,
      color: colors.text,
    },
    email: {
      ...typography.caption,
      color: colors.textMuted,
    },
    editButton: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.button,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
    },
    editText: {
      ...typography.label,
      color: colors.text,
    },
    cancel: {
      alignItems: "center",
      marginTop: spacing.md,
    },
    cancelText: {
      ...typography.label,
      color: colors.primary,
    },
    sectionLabel: {
      ...typography.caption,
      color: colors.textMuted,
      marginTop: spacing.md,
    },
    segmented: {
      flexDirection: "row",
      backgroundColor: colors.surfaceAlt,
      borderRadius: radius.button,
      padding: spacing.xs,
    },
    segment: {
      flex: 1,
      alignItems: "center",
      paddingVertical: spacing.sm,
      borderRadius: radius.button,
    },
    segmentSelected: {
      backgroundColor: colors.surface,
    },
    segmentText: {
      ...typography.label,
      color: colors.textMuted,
    },
    segmentTextSelected: {
      color: colors.text,
    },
    logoutButton: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.card,
      paddingVertical: spacing.lg,
      alignItems: "center",
      marginTop: spacing.xl,
    },
    logoutText: {
      ...typography.label,
      color: colors.danger,
    },
  });
}
