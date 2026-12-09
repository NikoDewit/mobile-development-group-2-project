// login screen (1.1) and its wrong-password error state (1.2)
// on success the session guard in the root layout moves the user into the app

import { ErrorBanner } from "@/components/ErrorBanner";
import { PrimaryButton } from "@/components/PrimaryButton";
import { TextField } from "@/components/TextField";
import {
  lightColors,
  spacing,
  typography,
  useTheme,
  type ThemeColors,
} from "@/constants/theme";
import { signInWithEmail } from "@/services/auth";
import { Link } from "expo-router";
import { useMemo, useState } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// the message auth.ts gives back when the email or password is wrong
const WRONG_LOGIN_MESSAGE = "Email or password is incorrect.";

export default function LoginScreen() {
  const { colors } = useTheme();
  // rebuild the styles only when the colours change (light/dark switch)
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isWrongPassword, setIsWrongPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  async function handleLogin() {
    // stop here if a box is empty so we don't call supabase for nothing
    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      setIsWrongPassword(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    setIsWrongPassword(false);

    const result = await signInWithEmail(email, password);

    setIsLoading(false);

    // if it worked we don't navigate here, the session guard sees the login and moves us
    if (result.error) {
      if (result.error === WRONG_LOGIN_MESSAGE) {
        // wrong password gets the message from the design and a red password box (screen 1.2)
        setError(
          "That email and password don't match. Try again or reset your password.",
        );
        setIsWrongPassword(true);
      } else {
        // anything else (like no internet) just shows what auth.ts says
        setError(result.error);
      }
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      {/* logo, app name and tagline */}
      <View style={styles.header}>
        {/* logo inside a rounded blue square, like an app icon */}
        <View style={styles.logoBox}>
          <Image
            source={require("../../../assets/images/potluck-logo.png")}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>
        <Text style={styles.title}>PotLuck</Text>
        <Text style={styles.subtitle}>
          Split costs and track budgets with your people.
        </Text>
      </View>

      {/* the form */}
      <View style={styles.form}>
        {/* red banner at the top, only shows when something went wrong */}
        {error && <ErrorBanner message={error} />}

        <TextField
          label="Email"
          value={email}
          onChangeText={setEmail}
          placeholder="alex@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <TextField
          label="Password"
          value={password}
          onChangeText={setPassword}
          placeholder="Password"
          secureTextEntry
          autoCapitalize="none"
          // only the password box goes red when it's wrong
          errorText={isWrongPassword ? "Incorrect password" : undefined}
        />

        {/* button text changes to "Try again" after an error, like the design */}
        <PrimaryButton
          title={error ? "Try again" : "Log in"}
          onPress={handleLogin}
          isLoading={isLoading}
        />
      </View>

      {/* links at the bottom */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>
          New to PotLuck?{" "}
          <Link href="/create-account" style={styles.link}>
            Create account
          </Link>
        </Text>
        {/* the error state only shows create account, so hide this one then */}
        {!error && (
          <Text style={styles.footerText}>
            Have an invite?{" "}
            {/* you need an account before joining, so this goes to sign up for now */}
            <Link href="/create-account" style={styles.link}>
              Join a group
            </Link>
          </Text>
        )}
      </View>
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
      justifyContent: "space-between",
    },
    header: {
      alignItems: "center",
      marginTop: 64,
    },
    // rounded square behind the logo, the darker theme blue in both light and dark mode
    // so the green in the logo stands out
    logoBox: {
      width: 72,
      height: 72,
      borderRadius: 20,
      backgroundColor: lightColors.primaryPressed,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: spacing.md,
    },
    // the logo itself, smaller so it sits inside the box with some space around it
    logo: {
      width: 44,
      height: 44,
    },
    title: {
      ...typography.title,
      color: colors.text,
    },
    subtitle: {
      ...typography.body,
      color: colors.textMuted,
      marginTop: spacing.xs,
      textAlign: "center",
    },
    form: {
      marginTop: 40,
    },
    footer: {
      alignItems: "center",
      gap: spacing.sm,
      marginBottom: spacing.xl,
    },
    footerText: {
      ...typography.body,
      color: colors.text,
    },
    link: {
      ...typography.body,
      color: colors.primary,
    },
  });
}
