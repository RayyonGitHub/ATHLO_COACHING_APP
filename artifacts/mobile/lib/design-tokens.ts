/**
 * Design tokens — single source of truth for inline styles not covered by Tailwind.
 * Use these for shadows, dynamic rgba tints, and elevation levels.
 */

export const C = {
  primary:       "#FF6B00",
  primaryMuted:  "rgba(255,107,0,0.12)",
  primaryBorder: "rgba(255,107,0,0.30)",

  success:       "#22C55E",
  successMuted:  "rgba(34,197,94,0.12)",

  warning:       "#F59E0B",
  warningMuted:  "rgba(245,158,11,0.12)",

  danger:        "#EF4444",
  dangerMuted:   "rgba(239,68,68,0.12)",

  indigo:        "#6366F1",
  indigoMuted:   "rgba(99,102,241,0.12)",

  strava:        "#FC4C02",

  bg:        "#121212",
  bgDeep:    "#0B0B0F",
  card:      "#1E1E1E",
  surface:   "#252525",
  cardAlt:   "#2D2D2D",
  border:    "#2D2D2D",
  borderMid: "#383838",

  text:      "#FFFFFF",
  textSub:   "#9CA3AF",
  textMuted: "#4B5563",
} as const;

/** Convert a 6-digit hex to rgba with given alpha (0–1). */
export function muted(hex: string, alpha = 0.12): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export const shadow = {
  /** Glowing orange — use on primary CTA buttons. */
  primary: {
    shadowColor: "#FF6B00",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.45,
    shadowRadius: 14,
    elevation: 8,
  },
  /** Coloured glow — use on timer/stat cards. */
  glow: (color: string) => ({
    shadowColor: color,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.30,
    shadowRadius: 18,
    elevation: 6,
  }),
  /** Subtle card lift — use on elevated cards. */
  soft: {
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.30,
    shadowRadius: 8,
    elevation: 4,
  },
} as const;
