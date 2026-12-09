/*
 * File: TextField.tsx
 * Author: Caelan (component), Douglas Dickens (theme update)
 * Date: 2026-12-08
 *
 * Reusable text field with a label above the input and a red border when there's an error.
 * Props: label, hasError, helperText (grey hint), errorText (red message), plus every normal
 * TextInput prop (value, onChangeText, secureTextEntry and so on), which are passed straight through.
 * It reads colours, text styles, spacing and sizes from useTheme(), so it follows light and dark mode,
 * and treats a passed errorText as an error even without hasError.
 * It renders the label, the input, and either the error text or the helper text underneath.
 */

import { useTheme } from "@/constants/theme";
import { StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";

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

  // passing errorText also turns the border red, so you don't need both
  const showError = hasError || Boolean(errorText);
  
  // extract theme values for consistent styling
  const { colors, spacing, typography, sizes, radius } = useTheme();
  
  return (
    <View style={{ marginBottom: spacing.lg }}>
      <Text style={[typography.label, styles.label, { color: colors.text }]}>{label}</Text>
      <TextInput
        style={[
          typography.body,
          styles.input,
          {
            height: sizes.inputHeight,
            borderRadius: radius.input,
            paddingHorizontal: spacing.md,
            backgroundColor: colors.surface,
            borderColor: showError ? colors.danger : colors.border,
            color: colors.text,
          },
          showError && styles.inputError,
          style,
        ]}
        placeholderTextColor={colors.textMuted}
        {...inputProps}
      />
      {/* red error text wins over the grey hint if both are passed */}
      {errorText ? (
        <Text style={[typography.caption, styles.message, { color: colors.danger }]}>{errorText}</Text>
      ) : (
        helperText && (
          <Text style={[typography.caption, styles.message, { color: colors.textMuted }]}>{helperText}</Text>
        )
      )}
    </View>
  );
}

// Static styles
const styles = StyleSheet.create({
  label: {
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    lineHeight: undefined, // body's lineHeight would push the text off-centre in a fixed-height input
  },
  inputError: {
    borderWidth: 1.5,
  },
  message: {
    marginTop: 6,
  },
});