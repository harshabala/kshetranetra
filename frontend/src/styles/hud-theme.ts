/** Semantic event colors — mapped to DESIGN.md accent palette */
export const colors = {
  bg: "#0a0a0a",
  surface: "#191919",
  card: "#191919",
  friendly: "#a0c3ec",
  info: "#c4b5fd",
  warning: "#ff7a17",
  hostile: "#e85d5d",
  highlight: "#ffffff",
  neutral: "#7d8187",
} as const;

export const eventColors: Record<string, string> = {
  combat: colors.hostile,
  movement: colors.highlight,
  diplomatic: colors.neutral,
  supply: colors.warning,
  naval: colors.info,
  cyber: colors.friendly,
  escalation: colors.hostile,
};