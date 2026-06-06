/** Shared HUD design tokens for login, ops, and intel surfaces. */
export const HUD = {
  bg: '#0a0a0a',
  green: '#00ff41',
  amber: '#ffbf00',
  red: '#ff0040',
  cyan: '#00e5ff',
  dimGreen: '#004d18',
  dimAmber: '#4d3800',
} as const;

export const tokens = {
  bg: {
    app: '#0d0f15',
    panel: '#0e1220',
    auth: '#000000',
    hud: HUD.bg,
  },
  text: {
    primary: '#f0e6cc',
    body: '#ddd5c0',
    muted: '#6a788c',
    accent: '#c9983a',
    highlight: '#e8b84b',
    danger: '#b84444',
    success: HUD.green,
    auth: HUD.green,
    warning: HUD.amber,
    critical: HUD.red,
    info: HUD.cyan,
  },
  border: {
    panel: 'rgba(55,68,100,0.40)',
    accent: 'rgba(201,152,58,0.20)',
    accentStrong: 'rgba(201,152,58,0.35)',
  },
  font: {
    serif: 'var(--font-serif, ui-serif, Georgia, serif)',
    mono: 'ui-monospace, monospace',
    sans: 'ui-sans-serif, system-ui, sans-serif',
  },
} as const;

/** Tailwind class shortcuts — prefer these over raw hex in app pages. */
export const hudClasses = {
  panel: 'hud-panel rounded-2xl border border-[rgba(55,68,100,0.40)] bg-[#0e1220]',
  kicker: 'font-mono text-[9px] tracking-[0.30em] uppercase text-[#c9983a]',
  title: 'font-serif italic text-[#f0e6cc] font-semibold',
  authInput:
    'w-full bg-black border border-hud-green/50 text-hud-green px-4 py-2 placeholder-hud-green/30 focus:outline-none focus:border-hud-green',
  authButton:
    'w-full bg-hud-green/10 border border-hud-green/50 text-hud-green py-3 hover:bg-hud-green/20 uppercase text-sm tracking-wider font-bold disabled:opacity-50',
  bgApp: 'bg-hud-bg',
  textSuccess: 'text-hud-green',
  textWarning: 'text-hud-amber',
  textDanger: 'text-hud-red',
  textInfo: 'text-hud-cyan',
  bgSuccess: 'bg-hud-green',
  bgWarning: 'bg-hud-amber',
  bgDanger: 'bg-hud-red',
  bgInfo: 'bg-hud-cyan',
  borderSuccess: 'border-hud-green',
  borderWarning: 'border-hud-amber',
  borderDanger: 'border-hud-red',
  borderInfo: 'border-hud-cyan',
  loadingPulse: 'text-hud-green animate-pulse font-mono',
  errorText: 'text-hud-red font-mono',
} as const;