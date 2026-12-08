// create account screen (1.3)
// on success the session guard moves the user into the app, or we tell them to confirm their email

import { PrimaryButton } from "@/components/PrimaryButton";
import { TextField } from "@/components/TextField";
import {
    sizes,
    spacing,
    typography,
    useTheme,
    type ThemeColors,
} from "@/constants/theme";
import { signUpWithEmail } from "@/services/auth";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// which box the error belongs to, so only that one goes red
type ErrorField = "name" | "email" | "password" | "confirm" | "form" | null;

export default function CreateAccountScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  // rebuild the styles only when the colours change (light/dark switch)
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [errorField, setErrorField] = useState<ErrorField>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // shows an error and marks which box it's about
  function showError(text: string, field: ErrorField) {
    setError(text);
    setErrorField(field);
  }

  // go back to login, or open it directly if there's nothing to go back to
  // (happens on the web preview when this page is opened or refreshed directly)
  function goToLogin() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/login");
    }
  }

  async function handleCreateAccount() {
    setMessage(null);

    // check the boxes before calling supabase
    if (!name.trim()) return showError("Please enter your name.", "name");
    if (!email.trim()) return showError("Please enter your email.", "email");
    if (password.length < 8) {
      return showError("Password must be at least 8 characters.", "password");
    }
    if (password !== confirmPassword) {
      return showError("Passwords don't match.", "confirm");
    }

    setIsLoading(true);
    setError(null);
    setErrorField(null);

    const result = await signUpWithEmail(email, password, name);

    setIsLoading(false);

    if (result.error) {
      // supabase errors (like email already used) aren't about one box, so mark the whole form
      showError(result.error, "form");
      return;
    }

    // if email confirmation is on, there's no login yet so tell them to check their email
    // otherwise the session guard moves them into the app on its own
    if (result.needsEmailConfirmation) {
      setMessage("Check your email to confirm your account, then log in.");
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      {/* back to login */}
      <Pressable onPress={goToLogin} style={styles.back} hitSlop={12}>
        <Ionicons name="chevron-back" size={sizes.icon} color={colors.text} />
      </Pressable>

      <Text style={styles.title}>Create your account</Text>

      <TextField
        label="Name"
        value={name}
        onChangeText={setName}
        placeholder="Alex"
        autoCapitalize="words"
        hasError={errorField === "name" || errorField === "form"}
      />
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        placeholder="alex@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
        hasError={errorField === "email" || errorField === "form"}
      />
      <TextField
        label="Password"
        value={password}
        onChangeText={setPassword}
        placeholder="Password"
        secureTextEntry
        autoCapitalize="none"
        helperText="At least 8 characters"
        hasError={errorField === "password" || errorField === "form"}
      />
      <TextField
        label="Confirm password"
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        placeholder="Confirm password"
        secureTextEntry
        autoCapitalize="none"
        hasError={errorField === "confirm" || errorField === "form"}
      />

      {/* error or "check your email" message, only one shows at a time */}
      {error && <Text style={styles.error}>{error}</Text>}
      {message && <Text style={styles.message}>{message}</Text>}

      <PrimaryButton
        title="Create account"
        onPress={handleCreateAccount}
        isLoading={isLoading}
      />

      {/* back to login, same as the back arrow */}
      <Text style={styles.footerText}>
        Already have an account?{" "}
        <Text style={styles.link} onPress={goToLogin}>
          Log in
        </Text>
      </Text>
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
    back: {
      marginTop: spacing.lg,
      marginBottom: spacing.xl,
      alignSelf: "flex-start",
    },
    title: {
      ...typography.display,
      color: colors.text,
      marginBottom: spacing.xxl,
    },
    error: {
      ...typography.label,
      color: colors.danger,
      marginBottom: spacing.md,
    },
    message: {
      ...typography.label,
      color: colors.successText,
      marginBottom: spacing.md,
    },
    footerText: {
      ...typography.body,
      color: colors.text,
      textAlign: "center",
      marginTop: spacing.xl,
    },
    link: {
      ...typography.body,
      color: colors.primary,
    },
  });
}
