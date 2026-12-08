// login screen (1.1) and its wrong-password error state (1.2)
// on success the session guard in the root layout moves the user into the app
// TODO: switch colours, font and spacing to doug's theme.ts once it's pushed

import { PrimaryButton } from "@/components/PrimaryButton";
import { TextField } from "@/components/TextField";
import { colors } from "@/constants/colors";
import { signInWithEmail } from "@/services/auth";
import { Link } from "expo-router";
import { useState } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function handleLogin() {
    // stop here if a box is empty so we don't call supabase for nothing
    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    setIsLoading(true);
    setError(null);

    const result = await signInWithEmail(email, password);

    setIsLoading(false);

    // if it worked we don't navigate here, the session guard sees the login and moves us
    if (result.error) {
      setError(result.error);
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      {/* logo, app name and tagline */}
      <View style={styles.header}>
        {/* app logo from the assets folder */}
        <Image
          source={require("../../../assets/images/potluck-logo.png")}
          style={styles.logo}
          resizeMode="contain"
        />
        <Text style={styles.title}>PotLuck</Text>
        <Text style={styles.subtitle}>
          Split costs and track budgets with your people.
        </Text>
      </View>

      {/* the form */}
      <View style={styles.form}>
        <TextField
          label="Email"
          value={email}
          onChangeText={setEmail}
          placeholder="alex@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          hasError={error !== null}
        />
        <TextField
          label="Password"
          value={password}
          onChangeText={setPassword}
          placeholder="Password"
          secureTextEntry
          autoCapitalize="none"
          hasError={error !== null}
        />

        {/* only shows when something went wrong (screen 1.2) */}
        {error && <Text style={styles.error}>{error}</Text>}

        <PrimaryButton
          title="Log in"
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
        <Text style={styles.footerText}>
          Have an invite?{" "}
          {/* you need an account before joining, so this goes to sign up for now */}
          <Link href="/create-account" style={styles.link}>
            Join a group
          </Link>
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: 20,
    justifyContent: "space-between",
  },
  header: {
    alignItems: "center",
    marginTop: 64,
  },
  logo: {
    width: 72,
    height: 72,
    marginBottom: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    color: colors.text,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textMuted,
    marginTop: 4,
    textAlign: "center",
  },
  form: {
    marginTop: 40,
  },
  error: {
    color: colors.danger,
    fontSize: 13,
    marginBottom: 12,
  },
  footer: {
    alignItems: "center",
    gap: 8,
    marginBottom: 24,
  },
  footerText: {
    fontSize: 14,
    color: colors.text,
  },
  link: {
    color: colors.primary,
    fontWeight: "500",
  },
});
