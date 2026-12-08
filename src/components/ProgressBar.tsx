/*
 * File: ProgressBar.tsx
 * Author: Douglas Dickens
 * Date: 2026-12-08
 *
 * A horizontal bar that fills to a percentage, used for budget spent vs. limit.
 * Props: percent (0-100, can go past 100 when over budget), tone (optional colour override)
 * and height (bar thickness in px, 8 by default).
 * It clamps the fill between 0% and 100% so an over-budget bar stops at full
 * picks green, yellow or red from the 80% and 100% budget thresholds unless a tone is passed in.
 * It renders a grey track View with a coloured fill View inside, labelled for screen readers.
 */

import { useTheme } from "@/constants/theme";
import { StyleSheet, View } from "react-native";

// Thresholds
// From the budget spec: warn at 80% of the limit, over budget at 100%.
export const BUDGET_WARNING_PERCENT = 80;
export const BUDGET_OVER_PERCENT = 100;

export type ProgressTone = "success" | "warning" | "danger";

export function getProgressTone(percent: number): ProgressTone {
  if (percent >= BUDGET_OVER_PERCENT) return "danger";
  if (percent >= BUDGET_WARNING_PERCENT) return "warning";
  return "success";
}

// Types
type ProgressBarProps = {
  percent: number;
  tone?: ProgressTone;
  height?: number;
};

// Component
export function ProgressBar({ percent, tone, height = 8 }: ProgressBarProps) {
  const { colors } = useTheme();

  // NaN (e.g. 0 / 0 when there's no limit) or negative becomes 0
  const safePercent = Number.isFinite(percent) ? Math.max(0, percent) : 0;
  // 130% spent still draws a full bar, not one that overflows
  const fillPercent = Math.min(safePercent, 100);
  const fillColor = colors[tone ?? getProgressTone(safePercent)];

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(safePercent) }}
      style={[styles.track, { height, borderRadius: height / 2, backgroundColor: colors.surfaceAlt }]}
    >
      <View
        style={[
          styles.fill,
          { width: `${fillPercent}%`, borderRadius: height / 2, backgroundColor: fillColor },
        ]}
      />
    </View>
  );
}

// Static styles
const styles = StyleSheet.create({
  track: {
    width: "100%",
    overflow: "hidden", // keeps the fill's corners inside the track
  },
  fill: {
    height: "100%",
  },
});