import type { TextStyle } from 'react-native';

export const fonts = {
  display: 'PlayfairDisplay_500Medium',
  displayItalic: 'PlayfairDisplay_400Regular_Italic',
  displaySemiBold: 'PlayfairDisplay_600SemiBold',
  displayBold: 'PlayfairDisplay_700Bold',
  sans: 'Inter_400Regular',
  sansMedium: 'Inter_500Medium',
  sansSemiBold: 'Inter_600SemiBold',
  sansBold: 'Inter_700Bold',
} as const;

export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
  huge: 56,
} as const;

export const radius = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 26,
  pill: 999,
} as const;

export type TextVariant =
  | 'display'
  | 'displayItalic'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'title'
  | 'body'
  | 'bodyMedium'
  | 'label'
  | 'caption'
  | 'overline'
  | 'amountLarge'
  | 'amount';

export const typography: Record<TextVariant, TextStyle> = {
  display: {
    fontFamily: fonts.display,
    fontSize: 40,
    lineHeight: 46,
    letterSpacing: -0.6,
  },
  displayItalic: {
    fontFamily: fonts.displayItalic,
    fontSize: 30,
    lineHeight: 38,
    letterSpacing: -0.3,
  },
  h1: {
    fontFamily: fonts.display,
    fontSize: 31,
    lineHeight: 37,
    letterSpacing: -0.4,
  },
  h2: {
    fontFamily: fonts.display,
    fontSize: 25,
    lineHeight: 31,
    letterSpacing: -0.2,
  },
  h3: {
    fontFamily: fonts.display,
    fontSize: 20,
    lineHeight: 26,
  },
  title: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 16,
    lineHeight: 22,
    letterSpacing: -0.1,
  },
  body: {
    fontFamily: fonts.sans,
    fontSize: 14.5,
    lineHeight: 21,
  },
  bodyMedium: {
    fontFamily: fonts.sansMedium,
    fontSize: 14.5,
    lineHeight: 21,
  },
  label: {
    fontFamily: fonts.sansMedium,
    fontSize: 13,
    lineHeight: 18,
  },
  caption: {
    fontFamily: fonts.sans,
    fontSize: 11.5,
    lineHeight: 16,
  },
  overline: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  amountLarge: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -1,
    fontVariant: ['tabular-nums'],
  },
  amount: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 14.5,
    lineHeight: 20,
    fontVariant: ['tabular-nums'],
  },
};

export const shadows = {
  card: {
    shadowColor: '#1F2A1F',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 20,
    elevation: 2,
  },
  floating: {
    shadowColor: '#1F2A1F',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.16,
    shadowRadius: 24,
    elevation: 8,
  },
} as const;
