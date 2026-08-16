/**
 * PitGuard design tokens.
 *
 * This is a fixed, single-theme field app (no dark-mode toggle per spec) —
 * colours are hard-pinned to the pitch-deck palette so slides and app read
 * as one product, and stay legible in direct sunlight in a dusty pit.
 */

export const Palette = {
  navy: '#10365A',
  blue: '#2E75B6',
  steel: '#5B7C99',
  green: '#1F7A4D',
  amber: '#E8960C',
  // Not in the source palette table, which merges Watch/Warn under amber —
  // added so the 4-tier status card (Safe/Watch/Warn/Evacuate) called out on
  // "My Status" has 4 visually distinct colours, never colour-alone.
  orange: '#D9731C',
  red: '#B62A1C',
  light: '#EAF1F8',
  ink: '#1B2B3A',
  white: '#FFFFFF',
} as const;

export type Tier = 'SAFE' | 'WATCH' | 'WARN' | 'EVACUATE';

export const TierConfig: Record<
  Tier,
  { label: string; color: string; onColor: string; icon: 'shield-checkmark' | 'eye' | 'warning' | 'alert' }
> = {
  SAFE: { label: 'Safe', color: Palette.green, onColor: Palette.white, icon: 'shield-checkmark' },
  WATCH: { label: 'Watch', color: Palette.amber, onColor: Palette.ink, icon: 'eye' },
  WARN: { label: 'Warn', color: Palette.orange, onColor: Palette.white, icon: 'warning' },
  EVACUATE: { label: 'Evacuate', color: Palette.red, onColor: Palette.white, icon: 'alert' },
};

export const Colors = {
  background: Palette.white,
  card: Palette.light,
  cardAlt: '#DCE7F3',
  border: '#C7D6E6',
  text: Palette.ink,
  textMuted: Palette.steel,
  headerBg: Palette.navy,
  headerText: Palette.white,
  primary: Palette.blue,
  link: Palette.blue,
} as const;

// Minimum touch target / body text sizes from the spec — "readable in a
// dusty pit in sunlight": min 56dp touch targets, min 16sp body text.
export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const Radii = {
  sm: 8,
  md: 14,
  lg: 20,
  pill: 999,
} as const;

export const Type = {
  body: 16,
  bodyLg: 18,
  label: 14,
  h3: 20,
  h2: 26,
  h1: 34,
  display: 48,
} as const;

export const MinTouchTarget = 56;
