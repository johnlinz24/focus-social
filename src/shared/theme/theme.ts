import { Platform } from 'react-native';
import palette from '@/shared/theme/palette';

export const Colors = {
  light: {
    text: palette.ink,
    background: palette.bg,
    surface: palette.surface,
    border: palette.border,
    tint: palette.primary,
    icon: palette.subtle,
    tabIconDefault: palette.subtle,
    tabIconSelected: palette.primary,
  },
  dark: {
    text: palette.dark.ink,
    background: palette.dark.bg,
    surface: palette.dark.surface,
    border: palette.dark.border,
    tint: palette.dark.primary,
    icon: palette.dark.muted,
    tabIconDefault: palette.dark.muted,
    tabIconSelected: palette.dark.primary,
  },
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
