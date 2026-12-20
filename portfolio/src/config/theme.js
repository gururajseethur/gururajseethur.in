/**
 * THEME — colour and typography tokens shared by canvas renderers and CSS.
 * CSS mirrors these values in src/styles/tokens.css. If you change a colour here,
 * change the matching --token there too.
 */
export const theme = {
  cyan: '#19e6f0',          // terminal borders, circuitry, cyber eye
  cyanSoft: 'rgba(25,230,240,0.35)',
  cyanDeep: '#0aa7c2',
  magenta: '#ff2bd6',       // "100%" on SYSTEM CHECK line (from reference)
  silver: '#d9dde2',
  silverDark: '#7d848c',
  black: '#000000',
  nearBlack: '#05070a',
  navy: '#0a1626',
  navySurface: '#0e1d31',
  white: '#f4f7fa',
  red: '#e8203a',           // cyber intro surname plate / targeting circle

  fonts: {
    terminal: '"Share Tech Mono", ui-monospace, monospace',
    display: 'Orbitron, "Share Tech Mono", sans-serif',
    body: 'Inter, system-ui, sans-serif',
  },
};
