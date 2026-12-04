/**
 * "Note to Self" palette, the app's single source of colour (see .impeccable/surfaces/prototype-index-html.md).
 * Night-first warm paper; ballpoint blue only for the owner's own notes; red pencil for what the app enforces.
 * Used by tailwind.config.js (as `app-*` classes), theme.ts, and native colors.xml (keep those in step).
 */
const paper = '#1F1E1B';
const ink = '#EFEAE0';
const graphite = '#9A958A';

module.exports = {
  paper,
  'paper-2': '#2A2925',
  'paper-3': '#34322D',
  ink,
  graphite,
  hair: '#3A3833',
  edge: '#6E6A61',
  pen: '#8EA8F5',
  pencil: '#E07A6A',
  'pencil-ink': '#2A1512',
  scrim: 'rgba(10,10,9,0.6)',

  // Older names still used by shared building blocks.
  bg: paper,
  surface: '#2A2925',
  border: '#3A3833',
  mist: '#34322D',
  muted: graphite,
  subtle: graphite,
  primary: ink,
  'primary-light': '#8EA8F5',
  danger: '#E07A6A',
  'danger-light': '#E07A6A',
  success: '#8EA8F5',
  'success-light': '#8EA8F5',
};
