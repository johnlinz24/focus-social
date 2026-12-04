import { Platform } from 'react-native';
import palette from '@/shared/theme/palette';

/** The app has one world, night paper; light and dark resolve to the same colours. */
const paperColors = {
  text: palette.ink,
  background: palette.paper,
  surface: palette['paper-2'],
  border: palette.hair,
  tint: palette.ink,
  icon: palette.graphite,
  tabIconDefault: palette.graphite,
  tabIconSelected: palette.ink,
};

export const Colors = {
  light: paperColors,
  dark: paperColors,
};

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});
