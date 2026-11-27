/**
 * xAI-inspired design tokens — see frontend/DESIGN.md
 * Near-black canvas, white ink, pill-outline interactions, Geist Mono eyebrows.
 */
export const colors = {
  primary: '#ffffff',
  onPrimary: '#0a0a0a',
  ink: '#ffffff',
  inkHover: '#fafaf7',
  body: '#dadbdf',
  bodyMid: '#7d8187',
  mute: '#7d8187',
  hairline: '#212327',
  canvas: '#0a0a0a',
  canvasSoft: '#1a1c20',
  canvasCard: '#191919',
  canvasMid: '#363a3f',
  accentSunset: '#ff7a17',
  accentSunsetSoft: '#ffc285',
  accentDusk: '#7c3aed',
  accentTwilight: '#c4b5fd',
  accentBreeze: '#a0c3ec',
  accentMidnight: '#0d1726',
  hostile: '#e85d5d',
} as const;

/** Legacy HUD aliases — mapped to accent palette for backward compatibility */
export const HUD = {
  bg: colors.canvas,
  green: colors.accentBreeze,
  amber: colors.accentSunset,
  red: colors.hostile,
  cyan: colors.accentTwilight,
  dimGreen: colors.accentMidnight,
  dimAmber: '#4d2e0a',
} as const;

export const tokens = {
  bg: {
    app: colors.canvas,
    panel: colors.canvasCard,
    auth: colors.canvas,
    hud: colors.canvas,
  },
  text: {
    primary: colors.ink,
    body: colors.body,
    muted: colors.mute,
    accent: colors.accentSunset,
    highlight: colors.accentSunsetSoft,
    danger: colors.hostile,
    success: colors.accentBreeze,
    auth: colors.ink,
    warning: colors.accentSunset,
    critical: colors.hostile,
    info: colors.accentTwilight,
  },
  border: {
    panel: colors.hairline,
    accent: 'rgba(255, 255, 255, 0.25)',
    accentStrong: 'rgba(255, 255, 255, 0.40)',
  },
  font: {
    sans: 'var(--font-sans, Inter, system-ui, sans-serif)',
    mono: 'var(--font-mono, Geist Mono, ui-monospace, monospace)',
    display: 'var(--font-sans, Inter, system-ui, sans-serif)',
  },
  radius: {
    sm: '8px',
    pill: '9999px',
  },
} as const;

/** Tailwind class shortcuts — prefer these over raw hex in app pages. */
export const knClasses = {
  canvas: 'bg-canvas text-ink',
  card: 'bg-canvas-card border border-hairline rounded-sm',
  eyebrow: 'font-mono text-xs uppercase tracking-caption-mono-sm text-ink',
  displayXl: 'font-sans text-display-xl font-normal tracking-display-xl text-ink',
  displayMd: 'font-sans text-display-md font-normal tracking-display-md text-ink',
  bodyMd: 'font-sans text-body-md text-body',
  bodySm: 'font-sans text-body-sm text-body-mid',
  btnPrimary:
    'wargame-pressable inline-flex items-center justify-center rounded-pill bg-primary text-on-primary border border-primary px-3 py-1 text-button-md font-normal transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/40',
  btnOutline:
    'wargame-pressable inline-flex items-center justify-center rounded-pill bg-canvas text-ink border border-white/25 px-4 py-2 text-button-md font-normal transition-colors hover:border-white/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/40',
  btnOutlineSm:
    'wargame-pressable inline-flex items-center justify-center rounded-pill bg-canvas text-ink border border-white/25 px-3 py-1 text-button-md font-normal transition-colors hover:border-white/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/40',
  input:
    'w-full bg-canvas-soft text-ink border border-hairline rounded-sm px-4 py-3 text-body-md placeholder:text-body-mid focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze focus:border-white/40',
} as const;

/** @deprecated Use knClasses — kept for gradual migration */
export const hudClasses = {
  panel: 'kn-card',
  kicker: knClasses.eyebrow,
  title: 'font-sans text-display-sm font-normal tracking-display-sm text-ink',
  authInput: knClasses.input,
  authButton: knClasses.btnPrimary + ' w-full py-3 disabled:opacity-50',
  bgApp: 'bg-canvas',
  textSuccess: 'text-accent-breeze',
  textWarning: 'text-accent-sunset',
  textDanger: 'text-hostile',
  textInfo: 'text-accent-twilight',
  bgSuccess: 'bg-accent-breeze',
  bgWarning: 'bg-accent-sunset',
  bgDanger: 'bg-hostile',
  bgInfo: 'bg-accent-twilight',
  borderSuccess: 'border-accent-breeze',
  borderWarning: 'border-accent-sunset',
  borderDanger: 'border-hostile',
  borderInfo: 'border-accent-twilight',
  loadingPulse: 'text-ink animate-pulse font-mono text-body-sm',
  errorText: 'text-hostile font-mono text-body-sm',
} as const;