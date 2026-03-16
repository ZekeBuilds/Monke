import { Platform } from 'react-native';

// ─── Spent Brand Tokens ───────────────────────────────────────────────────────

export const S = {
  // Backgrounds
  bgPage: '#F4F3F0',       // warm off-white — the canvas
  bgSurface: '#FFFFFF',    // card surface
  bgDark: '#EA580C',       // orange-600 — hero card backgrounds
  bgDarkCard: '#C2410C',   // orange-700 — nested elements within hero
  bgInsight: '#FFFAED',    // warm cream for AI insight cards
  bgInsightBorder: '#F5E9C8',

  // Text
  text: '#111110',
  textSub: '#8A8785',
  textMuted: '#C4C0BA',
  textOnDark: '#FFFFFF',              // white — on orange cards
  textOnDarkSub: 'rgba(255,255,255,0.65)',  // soft white
  textOnDarkMuted: 'rgba(255,255,255,0.38)', // faint white

  // Brand — Orange (primary accent)
  orange: '#F97316',
  orangeBright: '#FB923C',  // on dark backgrounds
  orangeSoft: '#FFF7ED',    // light tint background
  orangeBorder: '#FED7AA',  // orange-200
  orangeDark: '#EA580C',    // deeper/pressed state
  orangeDim: '#9A3412',     // orange-800 — nested highlight inside orange hero cards

  // Accent — Green (budget / financial health)
  green: '#16A34A',
  greenBright: '#4ADE80',   // on dark backgrounds
  greenSoft: '#DCFCE7',
  greenDim: '#14532D',      // dark card nested

  // Accent — Amber (AI insights / warnings)
  amber: '#D97706',
  amberSoft: '#FEF3C7',
  amberBright: '#FCD34D',

  // Accent — Red (over budget / expense)
  red: '#DC2626',
  redSoft: '#FEE2E2',

  // Category dot colors
  dotBlue: '#3B82F6',
  dotPurple: '#8B5CF6',
  dotBlack: '#111110',
  dotRed: '#EF4444',
  dotGreen: '#22C55E',
  dotAmber: '#F59E0B',
  dotGray: '#9CA3AF',

  // UI Chrome
  border: '#E8E7E4',
  borderDark: 'rgba(0,0,0,0.18)',  // dividers on orange hero cards
  tabBar: '#FFFFFF',
  tabBarActive: '#F97316',   // orange brand primary
  tabBarInactive: '#B0ADA8',

  // Spacing
  radiusSm: 8,
  radiusMd: 12,
  radiusLg: 18,
  radiusXl: 22,
  radiusPill: 999,

  // Shadows
  shadowSm: {
    shadowColor: '#111110',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  shadowMd: {
    shadowColor: '#111110',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 8,
  },
  shadowLg: {
    shadowColor: '#111110',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.14,
    shadowRadius: 32,
    elevation: 14,
  },
};

// ─── Legacy Colors (kept for existing component compatibility) ─────────────────

const tintColorLight = '#111110';
const tintColorDark = '#F4F3F0';

export const Colors = {
  light: {
    text: '#111110',
    background: S.bgPage,
    tint: tintColorLight,
    icon: '#8A8785',
    tabIconDefault: '#B0ADA8',
    tabIconSelected: tintColorLight,
  },
  dark: {
    text: '#F4F3F0',
    background: '#111110',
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
