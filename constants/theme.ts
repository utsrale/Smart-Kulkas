/**
 * Centralized Fresh Super-App Green theme system for Smart Kulkas.
 * Cool blue-gray neutrals anchored by deep navy (#001f3e), inspired by
 * zalopay-vietnamese-e-wallet-super-app-DESIGN.md:
 * - Fresh Super-App Green (#03ca77 / #02a25f) for primary brand & actions
 * - Indigo (#6356e4) for AI/Recipes features
 * - Orange (#faa828) for use-soon warnings
 * - Red (#e31748) for expired/critical alerts
 */

import { Platform } from 'react-native';

export const Theme = {
  colors: {
    // Surfaces
    bg: '#f2f4f5',
    surface: '#ffffff',
    surfaceMuted: '#f2f4f5',
    surfaceBlue: '#f2f7ff',
    surfaceGreen: '#f2fcf8',
    surfaceSage: '#e6faf1',
    surfaceAccent: '#efeefc',

    // Brand
    primary: '#03ca77',
    primaryDark: '#02a25f',
    primarySoft: '#e6faf1',
    accent: '#6356e4',
    accentSoft: '#efeefc',
    accentBorder: '#e0ddfa',

    // Text (cool deep-navy & blue-gray)
    textPrimary: '#001f3e',
    textSecondary: '#334c65',
    textMuted: '#66798b',
    textDisabled: '#99a5b2',
    textOnPrimary: '#ffffff',

    // Borders
    border: '#e6e9ec',
    borderStrong: '#ccd2d8',
    borderSubtle: '#f2f4f5',
    borderBlue: '#cce1ff',
    borderSage: '#9aeac9',

    // Semantic status
    success: '#03ca77',
    successDark: '#015130',
    successBg: '#e6faf1',
    successBorder: '#9aeac9',
    warning: '#c88620',
    warningBase: '#faa828',
    warningBg: '#fff6ea',
    warningBorder: '#fddca9',
    danger: '#e31748',
    dangerDark: '#b61230',
    dangerBg: '#fce8ec',
    dangerBorder: '#f4a2b1',
    info: '#0068ff',
    infoBg: '#e6f0ff',
    infoBorder: '#99c3ff',
    teal: '#55b3f3',
    tealBg: '#eef7fe',

    // Scrim
    overlay: 'rgba(0, 31, 62, 0.45)',
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
    xxxl: 32,
  },
  radius: {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    pill: 999,
  },
  typography: {
    display: { fontSize: 30, fontWeight: '800' as const, lineHeight: 36 },
    title: { fontSize: 24, fontWeight: '800' as const, lineHeight: 30 },
    sectionTitle: { fontSize: 17, fontWeight: '700' as const, lineHeight: 24 },
    cardTitle: { fontSize: 16, fontWeight: '700' as const, lineHeight: 22 },
    body: { fontSize: 15, fontWeight: '400' as const, lineHeight: 22 },
    bodySmall: { fontSize: 13, fontWeight: '400' as const, lineHeight: 19 },
    caption: { fontSize: 12, fontWeight: '500' as const, lineHeight: 16 },
    label: { fontSize: 13, fontWeight: '600' as const, lineHeight: 18 },
    statNumber: { fontSize: 28, fontWeight: '800' as const, lineHeight: 34 },
  },
  shadows: {
    card: {
      boxShadow: '0 2px 6px rgba(0, 31, 62, 0.06)',
      elevation: 2,
    },
    elevated: {
      boxShadow: '0 8px 20px rgba(0, 31, 62, 0.10)',
      elevation: 6,
    },
    fab: {
      boxShadow: '0 6px 16px rgba(3, 202, 119, 0.30)',
      elevation: 6,
    },
    successCta: {
      boxShadow: '0 6px 16px rgba(3, 202, 119, 0.28)',
      elevation: 6,
    },
    sheet: {
      boxShadow: '0 -4px 16px rgba(0, 31, 62, 0.08)',
      elevation: 12,
    },
  },
} as const;

const tintColorLight = Theme.colors.primary;
const tintColorDark = Theme.colors.textOnPrimary;

export const Colors = {
  light: {
    text: Theme.colors.textPrimary,
    background: Theme.colors.bg,
    tint: tintColorLight,
    icon: Theme.colors.textSecondary,
    tabIconDefault: Theme.colors.textMuted,
    tabIconSelected: tintColorLight,
  },
  dark: {
    text: '#ECEDEE',
    background: '#151718',
    tint: tintColorDark,
    icon: '#9BA1A6',
    tabIconDefault: '#9BA1A6',
    tabIconSelected: tintColorDark,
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
