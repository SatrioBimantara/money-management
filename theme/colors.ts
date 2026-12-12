export const palette = {
  cream: '#F6F2E8',
  creamAlt: '#EFE9DC',
  ivory: '#FDFAF3',
  green: '#2C4A3A',
  greenDeep: '#20382C',
  sage: '#A9B9A0',
  sand: '#C2AE87',
  ink: '#1E241E',
  dark: '#101310',
  danger: '#D9534F',
} as const;

export type ColorSchemeName = 'light' | 'dark';

export interface AppColors {
  background: string;
  backgroundAlt: string;
  surface: string;
  surfaceRaised: string;
  surfaceMuted: string;
  ink: string;
  inkSoft: string;
  muted: string;
  faint: string;
  primary: string;
  primaryDeep: string;
  onPrimary: string;
  primarySoft: string;
  accent: string;
  accentSoft: string;
  sage: string;
  border: string;
  borderStrong: string;
  success: string;
  successSoft: string;
  danger: string;
  dangerSoft: string;
  warning: string;
  chartIncome: string;
  chartExpense: string;
  chartOther: string;
  chartGrid: string;
  overlay: string;
  shadow: string;
  tabInactive: string;
}

export const lightColors: AppColors = {
  background: '#F6F2E8',
  backgroundAlt: '#EFE9DC',
  surface: '#FDFAF3',
  surfaceRaised: '#FFFFFF',
  surfaceMuted: '#EFE9DC',
  ink: '#1E241E',
  inkSoft: '#495046',
  muted: '#787D70',
  faint: '#A4A79A',
  primary: '#2C4A3A',
  primaryDeep: '#20382C',
  onPrimary: '#F7F4EA',
  primarySoft: '#DEE6D8',
  accent: '#B7A27A',
  accentSoft: '#ECE3D1',
  sage: '#A9B9A0',
  border: '#E2DBCB',
  borderStrong: '#CEC5B1',
  success: '#4E7A4F',
  successSoft: '#DFE9DB',
  danger: '#D9534F',
  dangerSoft: '#F7E1DF',
  warning: '#B2863E',
  chartIncome: '#2C4A3A',
  chartExpense: '#C3AF86',
  chartOther: '#A9B9A0',
  chartGrid: '#E5DECD',
  overlay: 'rgba(20, 26, 20, 0.45)',
  shadow: 'rgba(38, 50, 38, 0.10)',
  tabInactive: '#8C8F82',
};

export const darkColors: AppColors = {
  background: '#101310',
  backgroundAlt: '#0B0E0B',
  surface: '#181C17',
  surfaceRaised: '#1E231D',
  surfaceMuted: '#242A22',
  ink: '#F1EEE3',
  inkSoft: '#D0D2C5',
  muted: '#9A9F91',
  faint: '#737A6E',
  primary: '#B6C9AB',
  primaryDeep: '#8FA789',
  onPrimary: '#142015',
  primarySoft: '#283327',
  accent: '#C8B58F',
  accentSoft: '#302B20',
  sage: '#A9B9A0',
  border: '#2A3128',
  borderStrong: '#3A4237',
  success: '#93B78F',
  successSoft: '#232F22',
  danger: '#E27A76',
  dangerSoft: '#382320',
  warning: '#D2A95D',
  chartIncome: '#A8C4A2',
  chartExpense: '#CBB78D',
  chartOther: '#6D8069',
  chartGrid: '#2A3128',
  overlay: 'rgba(0, 0, 0, 0.6)',
  shadow: 'rgba(0, 0, 0, 0.28)',
  tabInactive: '#7E8579',
};

export const colorsFor = (scheme: ColorSchemeName): AppColors =>
  scheme === 'dark' ? darkColors : lightColors;
