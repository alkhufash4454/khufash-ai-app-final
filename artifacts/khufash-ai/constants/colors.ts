/**
 * Semantic design tokens for Khufash AI.
 *
 * Bat-cave dark theme: deep black/charcoal surfaces with glowing neon
 * green (primary) and neon purple (secondary/accent) highlights.
 * The app is dark-mode only, so the `light` key below is intentionally
 * populated with the dark palette — there is no separate light theme.
 */

const colors = {
  light: {
    // Legacy aliases (kept for backward compatibility)
    text: '#F5F6FA',
    tint: '#3DFFA3',

    // Core surfaces
    background: '#07070B',
    foreground: '#F5F6FA',

    // Cards / elevated surfaces
    card: '#121218',
    cardForeground: '#F5F6FA',

    // Primary action color — neon green glow
    primary: '#3DFFA3',
    primaryForeground: '#04120A',

    // Secondary / accent — neon purple glow
    secondary: '#B571FF',
    secondaryForeground: '#120A1F',

    // Muted / subdued elements (dividers, timestamps, placeholders)
    muted: '#1A1A22',
    mutedForeground: '#8C8CA0',

    // Accent highlights (badges, selected items, focus rings)
    accent: '#B571FF',
    accentForeground: '#F5F6FA',

    // Destructive actions (delete, error states)
    destructive: '#FF5470',
    destructiveForeground: '#FFFFFF',

    // Borders and input outlines
    border: '#222230',
    input: '#1A1A24',

    // App-specific glow tokens
    glowGreen: '#3DFFA3',
    glowPurple: '#B571FF',
    surfaceElevated: '#16161F',
  },

  // Border radius (in px). Applies to cards, buttons, inputs, and modals.
  radius: 18,
};

export default colors;
