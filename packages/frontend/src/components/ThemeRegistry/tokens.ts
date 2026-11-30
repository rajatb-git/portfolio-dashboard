// Design tokens for the Portfolio Dashboard.
//
// The visual system pairs a trading-terminal core with modern-fintech chrome:
// a near-black canvas and monospaced figures for the data itself, wrapped in
// elevated panels with real depth and a generous type hierarchy.
//
// Colour discipline is the rule that holds it together. Blue is brand/action,
// amber is "look here", and green/red are reserved *exclusively* for gain and
// loss — in a portfolio app every colour a user sees should carry a number's
// meaning.

export type Mode = 'light' | 'dark';

// Surfaces
// ---------------------------------------------------------------------------
// Three planes, and the steps between them are large on purpose:
//   canvas (#07080b) → chrome (#0a0b0f) → panel (#14171d)
// The old ramp moved only ~5 RGB points between canvas and panel, so the whole
// app read as one flat sheet no matter how many borders were drawn on it.

export const SURFACE = {
  dark: {
    // A terminal-black canvas with panels that sit visibly *above* it. The
    // canvas→paper step is deliberately large (~13 RGB points): a 5-point step
    // reads as one flat sheet no matter how many borders are drawn on it.
    // Ink, not charcoal: every plane carries a little of the brand blue so the
    // gradient mark and the panels read as one family.
    canvas: '#06080f',
    sunken: '#0a0d17',
    paper: '#11141f',
    raised: '#191d2b',
    overlay: '#11141fe6',
    hover: 'rgba(255,255,255,0.055)',
    selected: 'rgba(59,130,246,0.16)',
    border: 'rgba(148,163,214,0.10)',
    borderStrong: 'rgba(148,163,214,0.22)',
    /** Top-edge catch-light. On near-black, this sells elevation where a
     *  drop shadow has almost nothing to darken. */
    highlight: 'inset 0 1px 0 rgba(255,255,255,0.06)',
    /** Hairline rule for terminal-style data regions that carry no card. */
    rule: 'rgba(255,255,255,0.06)',
  },
  light: {
    // Never pure white — a full-white canvas under dense tabular data is
    // fatiguing and flattens the card/canvas separation.
    canvas: '#eef1f8',
    // In light mode "elevated" means lighter, so the sidebar/top-bar plane sits
    // above the canvas rather than below it. At #e3e8f0 the brand blue landed
    // at 2.99:1 on this surface — a hair under the 3:1 UI-component floor.
    sunken: '#f5f7fa',
    paper: '#ffffff',
    raised: '#ffffff',
    overlay: '#ffffffe6',
    hover: 'rgba(15,23,42,0.045)',
    selected: 'rgba(59,130,246,0.10)',
    border: 'rgba(15,23,42,0.09)',
    borderStrong: 'rgba(15,23,42,0.20)',
    highlight: 'inset 0 1px 0 rgba(255,255,255,0.9)',
    rule: 'rgba(15,23,42,0.07)',
  },
} as const;

// The app uses "disabled" for captions and helper copy, not only for inert
// controls, so it has to clear WCAG AA (4.5:1) on every surface it sits on.
export const TEXT = {
  dark: {
    primary: '#f2f5fa',
    secondary: '#9aa4b5',
    disabled: '#7f8a9b',
  },
  light: {
    primary: '#0f1b2d',
    secondary: '#4a5a70',
    disabled: '#5f6d80',
  },
} as const;

// Brand
// ---------------------------------------------------------------------------
// The blue→indigo gradient is the product's identity and is mirrored by
// public/favicon.svg. Changing one requires changing the other.

export const BRAND = {
  gradient: 'linear-gradient(135deg, #3b82f6 0%, #6366f1 100%)',
  glow: '0 0 14px rgba(59,130,246,0.3)',
  from: '#3b82f6',
  to: '#6366f1',
} as const;

export const PRIMARY = {
  lighter: '#dbeafe',
  light: '#93c5fd',
  main: '#3b82f6',
  dark: '#1d4ed8',
  darker: '#1e3a8a',
  contrastText: '#ffffff',
} as const;

export const SECONDARY = {
  lighter: '#e0e7ff',
  light: '#a5b4fc',
  main: '#6366f1',
  dark: '#4338ca',
  darker: '#312e81',
  contrastText: '#ffffff',
} as const;

export const INFO = {
  lighter: '#cffafe',
  light: '#67e8f9',
  main: '#06b6d4',
  dark: '#0e7490',
  darker: '#164e63',
  contrastText: '#ffffff',
} as const;

export const SUCCESS = {
  lighter: '#dcfce7',
  light: '#86efac',
  main: '#22c55e',
  dark: '#15803d',
  darker: '#14532d',
  contrastText: '#04140a',
} as const;

export const WARNING = {
  lighter: '#fef3c7',
  light: '#fcd34d',
  main: '#f0b429',
  dark: '#b45309',
  darker: '#78350f',
  contrastText: '#1c1206',
} as const;

export const ERROR = {
  lighter: '#fee2e2',
  light: '#fca5a5',
  main: '#ef4444',
  dark: '#b91c1c',
  darker: '#7f1d1d',
  contrastText: '#ffffff',
} as const;

/**
 * Attention accent for data chrome — active sort column, live values, focused
 * rows. Blue stays the brand/action colour; amber marks "look here" without
 * borrowing the green/red that mean gain and loss.
 */
export const DATA_ACCENT = {
  dark: { main: '#f5b942', dim: '#8a6a24', bg: 'rgba(245,185,66,0.12)', border: 'rgba(245,185,66,0.3)' },
  light: { main: '#8a5a06', dim: '#a97b23', bg: 'rgba(138,90,6,0.10)', border: 'rgba(138,90,6,0.28)' },
} as const;

export const GREY = {
  0: '#ffffff',
  100: '#f8fafc',
  200: '#f1f5f9',
  300: '#e2e8f0',
  400: '#cbd5e1',
  500: '#94a3b8',
  600: '#64748b',
  700: '#475569',
  750: '#3b4a5f',
  800: '#1e293b',
  850: '#16213a',
  900: '#0f172a',
} as const;

// Sentiment
// ---------------------------------------------------------------------------
// Gain/loss is the single most-read signal in the app, so it gets its own scale
// that is tuned per mode for contrast rather than reusing success/error tokens.
// Every sentiment surface pairs colour with a direction glyph — colour alone
// fails for the ~8% of users with a red/green deficiency.

export type Sentiment = 'up' | 'down' | 'flat';

export const SENTIMENT = {
  dark: {
    up: { main: '#34d399', dim: '#6ee7b7', bg: 'rgba(52,211,153,0.12)', border: 'rgba(52,211,153,0.28)' },
    down: { main: '#f87171', dim: '#fca5a5', bg: 'rgba(248,113,113,0.12)', border: 'rgba(248,113,113,0.28)' },
    flat: { main: '#94a3b8', dim: '#cbd5e1', bg: 'rgba(148,163,184,0.12)', border: 'rgba(148,163,184,0.24)' },
  },
  light: {
    up: { main: '#0f7a4a', dim: '#116b45', bg: 'rgba(15,122,74,0.10)', border: 'rgba(15,122,74,0.26)' },
    down: { main: '#c81e1e', dim: '#a51616', bg: 'rgba(200,30,30,0.10)', border: 'rgba(200,30,30,0.26)' },
    flat: { main: '#5a6b82', dim: '#475569', bg: 'rgba(90,107,130,0.10)', border: 'rgba(90,107,130,0.22)' },
  },
} as const;

export const SENTIMENT_GLYPH: Record<Sentiment, string> = {
  up: 'tabler:trending-up',
  down: 'tabler:trending-down',
  flat: 'tabler:minus',
};

export function sentimentOf(value: number | null | undefined, epsilon = 0): Sentiment {
  if (value == null || Number.isNaN(value)) return 'flat';
  if (value > epsilon) return 'up';
  if (value < -epsilon) return 'down';
  return 'flat';
}

export function sentimentColors(mode: Mode, sentiment: Sentiment) {
  return SENTIMENT[mode][sentiment];
}

// Categorical series colours for charts — ordered for maximum perceptual
// distance at the first five entries, which covers most allocation views.
export const SERIES = [
  '#3b82f6',
  '#f0b429',
  '#06b6d4',
  '#a78bfa',
  '#f97316',
  '#22c55e',
  '#ec4899',
  '#14b8a6',
  '#8b5cf6',
  '#eab308',
] as const;

// Typography
// ---------------------------------------------------------------------------
// System stack: professional, zero network cost, and available offline for the
// PWA. Tabular numerals matter more than the typeface here — misaligned digits
// in a holdings table are a real legibility bug.

export const FONT_STACK = [
  '"Geist Variable"',
  '-apple-system',
  'BlinkMacSystemFont',
  '"Segoe UI"',
  'Inter',
  'Roboto',
  '"Helvetica Neue"',
  'Arial',
  '"M PLUS Rounded 1c"',
  'sans-serif',
].join(', ');

/** Headings, the page's anchor figures and the brand. Bricolage's optical
 *  sizing keeps it compact at 14px and characterful at 64px. */
export const FONT_STACK_DISPLAY = [
  '"Bricolage Grotesque Variable"',
  '"Geist Variable"',
  '-apple-system',
  'BlinkMacSystemFont',
  '"Segoe UI"',
  'sans-serif',
].join(', ');

export const FONT_STACK_MONO = [
  '"Geist Mono Variable"',
  'ui-monospace',
  'SFMono-Regular',
  '"SF Mono"',
  'Menlo',
  'Consolas',
  '"Liberation Mono"',
  'monospace',
].join(', ');

export const TABULAR = "'tnum' 1, 'lnum' 1, 'cv01' 1";

// Type scale — dense end of the ramp, because the app's job is to show many
// numbers at once. 12px is the floor for anything a user must read.
export const FONT_SIZE = {
  micro: '0.6875rem', // 11px — uppercase eyebrows, chip text
  xs: '0.75rem', // 12px — captions, metadata
  sm: '0.8125rem', // 13px — table cells, body
  md: '0.875rem', // 14px — default body
  lg: '1rem', // 16px — card titles
  xl: '1.125rem', // 18px — page titles
  display: '1.9375rem', // 31px — stat-tile figures
  hero: '2.75rem', // 44px — the portfolio total, the loudest thing on screen
} as const;

// Shape, spacing, motion
// ---------------------------------------------------------------------------

export const RADIUS = {
  xs: 4,
  sm: 6,
  md: 8,
  lg: 12,
  xl: 16,
  pill: 999,
} as const;

/** MUI spacing base stays at 8px; dense layouts step in half-units (`0.5` = 4px). */
export const SPACING_UNIT = 8;

export const DENSITY = {
  comfortable: { rowHeight: 38, cardPadding: 18, gap: 14 },
  compact: { rowHeight: 30, cardPadding: 12, gap: 8 },
} as const;

export type Density = keyof typeof DENSITY;

export const MOTION = {
  // Fast, functional easing. Nothing in a financial dashboard should feel
  // like it is performing for the user.
  instant: '80ms',
  fast: '140ms',
  normal: '200ms',
  slow: '320ms',
  easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
  easeOut: 'cubic-bezier(0.16, 1, 0.3, 1)',
  /** A slight overshoot for things that physically move to a new place —
   *  the nav indicator, segmented controls. Not for fades. */
  spring: 'cubic-bezier(0.34, 1.36, 0.64, 1)',
} as const;

export const FOCUS_RING = (color: string) => ({
  outline: `2px solid ${color}`,
  outlineOffset: '2px',
});

export const SHADOW = {
  dark: {
    xs: '0 1px 2px rgba(0,0,0,0.6)',
    sm: '0 2px 8px rgba(0,0,0,0.55), 0 1px 2px rgba(0,0,0,0.7)',
    md: '0 8px 24px rgba(0,0,0,0.6), 0 2px 6px rgba(0,0,0,0.7)',
    lg: '0 24px 60px rgba(0,0,0,0.75), 0 4px 12px rgba(0,0,0,0.6)',
  },
  light: {
    xs: '0 1px 2px rgba(15,23,42,0.07)',
    sm: '0 2px 8px rgba(15,23,42,0.09), 0 1px 2px rgba(15,23,42,0.05)',
    md: '0 8px 24px rgba(15,23,42,0.11), 0 2px 6px rgba(15,23,42,0.06)',
    lg: '0 24px 60px rgba(15,23,42,0.18), 0 4px 12px rgba(15,23,42,0.08)',
  },
} as const;

/** Height of the fixed application top bar, in px. */
export const TOPBAR_HEIGHT = 60;

/** Desktop nav rail: floats inside the viewport with this gap on each side. */
export const RAIL_GAP = 12;
export const RAIL_WIDTH = 84;
export const RAIL_EXPANDED_WIDTH = 252;
/** Height of the mobile bottom tab bar, before the safe-area inset. */
export const TABBAR_HEIGHT = 64;
