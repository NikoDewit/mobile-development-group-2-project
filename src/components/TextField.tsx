// reusable text field with a label aboce the input and a red border when there's an error
// used on the login and create account screens
// TODO: switch colours, font and spacing to doug's theme.ts once it's pushed

import { colors } from "@/constants/colors";
import {
    StyleSheet,
    Text,
    TextInput,
    View,
    type TextInputProps,
} from "react-native";

// takes everything a normal TextInput takes, a label and error flag
type TextFieldProps = TextInputProps & {
  label: string;
  hasError?: boolean;
};

export function TextField({
  label,
  hasError = false,
  style,
  ...inputProps
}: TextFieldProps) {
  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        // red border when hasError is true, and any extra style passed in
        style={[styles.input, hasError && styles.inputError, style]}
        placeholderTextColor={colors.textMuted}
        // passes value, onChangeText, secureTextEntry etc, straight to the input
        {...inputProps}
      />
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
  },
});
