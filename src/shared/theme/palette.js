/**
 * Neutral starter color palette — single source of truth.
 * Used by tailwind.config.js (as `app-*` classes) and by TS code for
 * props that can't take a className (icon colors, inline styles).
 */
module.exports = {
  ink: '#0f172a',
  primary: '#2563eb',
  'primary-dark': '#1d4ed8',
  'primary-light': '#eff6ff',
  muted: '#475569',
  subtle: '#64748b',
  bg: '#f8fafc',
  surface: '#ffffff',
  border: '#e2e8f0',
  mist: '#f1f5f9',
  danger: '#dc2626',
  'danger-light': '#fef2f2',
  success: '#16a34a',
  'success-light': '#f0fdf4',
  dark: {
    ink: '#f8fafc',
    bg: '#0f172a',
    surface: '#1e293b',
    border: '#334155',
    mist: '#1e293b',
    muted: '#94a3b8',
    primary: '#3b82f6',
    'primary-light': '#172554',
  },
};
