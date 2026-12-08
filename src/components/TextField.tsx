// reusable text field with a label above the input and a red border when there's an error
// can also show a grey hint or a red error message under the input

import {
    radius,
    sizes,
    spacing,
    typography,
    useTheme,
    type ThemeColors,
} from "@/constants/theme";
import { useMemo } from "react";
import {
    StyleSheet,
    Text,
    TextInput,
    View,
    type TextInputProps,
} from "react-native";

// takes everything a normal TextInput takes, plus a label, an error flag and optional messages
type TextFieldProps = TextInputProps & {
  label: string;
  hasError?: boolean;
  helperText?: string;
  errorText?: string;
};

export function TextField({
  label,
  hasError = false,
  helperText,
  errorText,
  style,
  ...inputProps
}: TextFieldProps) {
  const { colors } = useTheme();
  // rebuild the styles only when the colours change (light/dark switch)
  const styles = useMemo(() => createStyles(colors), [colors]);

  // passing errorText also turns the border red, so you don't need both
  const showError = hasError || Boolean(errorText);

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        // red border when there's an error, plus any extra style passed in
        style={[styles.input, showError && styles.inputError, style]}
        placeholderTextColor={colors.textMuted}
        // passes value, onChangeText, secureTextEntry etc. straight to the input
        {...inputProps}
      />
      {/* red error text wins over the grey hint if both are passed */}
      {errorText ? (
        <Text style={styles.errorText}>{errorText}</Text>
      ) : (
        helperText && <Text style={styles.helper}>{helperText}</Text>
      )}
    </View>
  );
}

// styles live in a function so they can use the current light or dark colours
function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    wrapper: {
      marginBottom: spacing.lg,
    },
    label: {
      ...typography.label,
      color: colors.text,
      marginBottom: spacing.sm,
    },
    input: {
      ...typography.body,
      height: sizes.inputHeight,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.input,
      paddingHorizontal: spacing.md,
      color: colors.text,
    },
    inputError: {
      borderColor: colors.danger,
      borderWidth: 1.5,
    },
    helper: {
      ...typography.caption,
      color: colors.textMuted,
      marginTop: spacing.sm,
    },
    errorText: {
      ...typography.caption,
      color: colors.danger,
      marginTop: spacing.sm,
    },
  });
}
