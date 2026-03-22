export const colors = {
  bg: "#0A0A0F",
  surface: "#111827",
  card: "#1A1A2E",
  friendly: "#00FF88",
  info: "#0088FF",
  warning: "#FF6600",
  hostile: "#FF0044",
  highlight: "#FFCC00",
  neutral: "#9966FF",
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
