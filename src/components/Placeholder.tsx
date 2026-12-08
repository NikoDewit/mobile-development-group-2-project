/*
 * Author: Douglas Dickens
 * Date: 2026-12-08
 *
 * A temporary screen that stands in for a real one until it is built
 * It takes a title and an optional note so it isn't treated as a route/finished screen
 * shows the taken title and note centred on the design standards' background colour.
 *
 * Every route uses it at first, so the whole app can be clicked through and tested
 * before any real screen exists. Teammates replace it with their own screen.
 */

import { StyleSheet, Text, View } from "react-native";

type Props = {
  title: string;
  /** extra line under the title, e.g. "Screen 1.6, owned by Caelan" */
  note?: string;
};

// Component
export default function PlaceholderScreen({ title, note }: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      {note ? <Text style={styles.note}>{note}</Text> : null}
    </View>
  );
}

// Styles (colours from the design standards, swap for theme.ts once it exists)
const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, backgroundColor: "#F7F9FC" },
  title: { fontSize: 22, fontWeight: "700", color: "#1A2233" },
  note: { marginTop: 8, fontSize: 13, color: "#5B6478", textAlign: "center" },
});