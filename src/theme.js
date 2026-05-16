// ╔══════════════════════════════════════════════════════════════╗
// ║  THEME — Cue List Generator                                   ║
// ║                                                              ║
// ║  Lighting designers spend their working hours in dark booths ║
// ║  staring at consoles, so DARK MODE is the default here       ║
// ║  (unlike the rest of the toolbox family, which defaults to   ║
// ║  light editorial). A light mode is available via toggle for  ║
// ║  daytime planning — the print stylesheet always forces light.║
// ║                                                              ║
// ║  Accent is warm amber #EAB308 — reads "lighting" without     ║
// ║  being on-the-nose. Doubles as a gel-color nod.              ║
// ╚══════════════════════════════════════════════════════════════╝

const dark = {
  name: 'dark',
  bg: '#0E0F12',
  surface: '#16181D',
  surfaceAlt: '#1C1F26',
  hover: '#22262E',

  border: '#2A2E37',
  borderHover: '#3A3F4A',
  borderActive: '#EAB308',

  text: '#F5F5F2',
  textBody: '#D8D8D2',
  textDim: '#9B9B95',
  textFaint: '#6B6B65',
  textInverse: '#0E0F12',

  accent: '#EAB308',
  accentDim: 'rgba(234,179,8,0.10)',
  accentBorder: 'rgba(234,179,8,0.32)',

  green: '#4ADE80',
  greenDim: 'rgba(74,222,128,0.10)',
  greenBorder: 'rgba(74,222,128,0.30)',

  amber: '#EAB308',
  amberDim: 'rgba(234,179,8,0.10)',
  amberBorder: 'rgba(234,179,8,0.30)',

  red: '#F87171',
  redDim: 'rgba(248,113,113,0.10)',
  redBorder: 'rgba(248,113,113,0.30)',

  purple: '#A78BFA',
  purpleDim: 'rgba(167,139,250,0.10)',
};

const light = {
  name: 'light',
  bg: '#FAFAF6',
  surface: '#FFFFFF',
  surfaceAlt: '#F3F2EC',
  hover: '#EEEDE7',

  border: '#E3E1D9',
  borderHover: '#CDC9BD',
  borderActive: '#1A1A1A',

  text: '#16140E',
  textBody: '#3A3730',
  textDim: '#6C685D',
  textFaint: '#9A9588',
  textInverse: '#FFFFFF',

  accent: '#B45309',
  accentDim: 'rgba(180,83,9,0.07)',
  accentBorder: 'rgba(180,83,9,0.25)',

  green: '#15803D',
  greenDim: 'rgba(21,128,61,0.07)',
  greenBorder: 'rgba(21,128,61,0.25)',

  amber: '#B45309',
  amberDim: 'rgba(180,83,9,0.07)',
  amberBorder: 'rgba(180,83,9,0.25)',

  red: '#B91C1C',
  redDim: 'rgba(185,28,28,0.07)',
  redBorder: 'rgba(185,28,28,0.25)',

  purple: '#6D28D9',
  purpleDim: 'rgba(109,40,217,0.07)',
};

export const THEMES = { dark, light };

export function getStoredTheme() {
  try {
    const v = localStorage.getItem('cuelist:theme');
    if (v === 'light' || v === 'dark') return v;
  } catch {}
  return 'dark';
}

export function setStoredTheme(name) {
  try { localStorage.setItem('cuelist:theme', name); } catch {}
}

// Legacy export — code that imports `theme` directly gets dark.
// Prefer using useTheme() in components so toggling actually re-renders.
export const theme = dark;

export const fonts = {
  body: "'Inter', 'DM Sans', 'Helvetica Neue', sans-serif",
  mono: "'JetBrains Mono', 'DM Mono', 'Menlo', monospace",
};

export const fontImport = `@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=JetBrains+Mono:wght@300;400;500;600&display=swap');`;

export const keyframes = `
  @keyframes spin { to { transform: rotate(360deg); } }
  @keyframes fadeIn { from { opacity:0; transform:translateY(6px); } to { opacity:1; transform:translateY(0); } }
  @keyframes fadeSlide { from { opacity:0; transform:translateY(-4px); } to { opacity:1; transform:translateY(0); } }
  @keyframes pulse { 0%,100% { opacity:1; } 50% { opacity:0.4; } }
`;

export function baseStyles(T) {
  return `
    ${fontImport}
    ${keyframes}
    * { box-sizing: border-box; margin: 0; }
    html, body { background: ${T.bg}; color: ${T.text}; font-family: ${fonts.body}; -webkit-font-smoothing: antialiased; }
    input, textarea, select, button { font-family: ${fonts.body}; }
    input:focus, textarea:focus, select:focus { border-color: ${T.accent} !important; box-shadow: 0 0 0 3px ${T.accentDim}; outline: none; }
    ::selection { background: ${T.accentDim}; color: ${T.text}; }
    ::-webkit-scrollbar { width: 8px; height: 8px; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-thumb { background: ${T.border}; border-radius: 4px; }
    ::-webkit-scrollbar-thumb:hover { background: ${T.borderHover}; }
    a { text-decoration: none; color: inherit; }

    @media print {
      @page { size: letter landscape; margin: 0.4in; }
      body, html { background: #FFFFFF !important; color: #000000 !important; }
      .no-print { display: none !important; }
      .print-only { display: block !important; }
      .print-table { background: #FFFFFF !important; color: #000000 !important; border-collapse: collapse !important; width: 100% !important; font-size: 10pt !important; }
      .print-table th, .print-table td { border: 1px solid #999 !important; color: #000 !important; background: #FFFFFF !important; padding: 4px 6px !important; vertical-align: top !important; }
      .print-table thead { background: #EEE !important; }
      .print-table tr { page-break-inside: avoid !important; }
      .print-mono { font-family: 'Courier New', Courier, monospace !important; }
      .print-block { color: #000 !important; }
    }
    .print-only { display: none; }
  `;
}
