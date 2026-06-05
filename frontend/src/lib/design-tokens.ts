/** Shared HUD design tokens for login, ops, and intel surfaces. */
export const tokens = {
  bg: {
    app: '#0d0f15',
    panel: '#0e1220',
    auth: '#000000',
  },
  text: {
    primary: '#f0e6cc',
    body: '#ddd5c0',
    muted: '#6a788c',
    accent: '#c9983a',
    highlight: '#e8b84b',
    danger: '#b84444',
    success: '#00ff41',
    auth: '#00ff41',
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

export const hudClasses = {
  panel: 'hud-panel rounded-2xl border border-[rgba(55,68,100,0.40)] bg-[#0e1220]',
  kicker: 'font-mono text-[9px] tracking-[0.30em] uppercase text-[#c9983a]',
  title: 'font-serif italic text-[#f0e6cc] font-semibold',
  authInput:
    'w-full bg-black border border-[#00ff41]/50 text-[#00ff41] px-4 py-2 placeholder-[#00ff41]/30 focus:outline-none focus:border-[#00ff41]',
  authButton:
    'w-full bg-[#00ff41]/10 border border-[#00ff41]/50 text-[#00ff41] py-3 hover:bg-[#00ff41]/20 uppercase text-sm tracking-wider font-bold disabled:opacity-50',
} as const;