// reusable text field with a label above the input and a red border when there's an error
// can also show a grey hint or a red error message under the input
// TODO: switch colours, font and spacing to doug's theme.ts once it's pushed

import { colors } from "@/constants/colors";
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

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.text,
    marginBottom: 6,
  },
  input: {
    height: 48,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 15,
    color: colors.text,
  },
  inputError: {
    borderColor: colors.danger,
    borderWidth: 1.5,
  },
  helper: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 6,
  },
  errorText: {
    fontSize: 12,
    color: colors.danger,
    marginTop: 6,
  },
});
