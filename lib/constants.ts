export const APP_NAME = 'Fintrack';
export const APP_TAGLINE = 'Track Today, Plan Tomorrow';
export const APP_VERSION = '1.0.0';

export const SUPPORT_EMAIL =
  process.env.EXPO_PUBLIC_SUPPORT_EMAIL?.trim() || 'support@fintrack.app';

export const INVITE_EMAIL_ENABLED =
  process.env.EXPO_PUBLIC_INVITE_EMAIL_ENABLED === 'true';

export const MAX_TRANSACTION_AMOUNT = 999_999_999_999;

export interface CategoryPreset {
  name: string;
  type: 'income' | 'expense';
  icon: string;
  color: string;
}

export const DEFAULT_CATEGORIES: CategoryPreset[] = [
  { name: 'Salary', type: 'income', icon: 'wallet', color: '#2C4A3A' },
  { name: 'Freelance', type: 'income', icon: 'briefcase', color: '#5B6F5A' },
  { name: 'Investment', type: 'income', icon: 'trending-up', color: '#7C6A4A' },
  { name: 'Gift', type: 'income', icon: 'gift', color: '#A9B9A0' },
  { name: 'Other Income', type: 'income', icon: 'plus-circle', color: '#8A5F52' },
  { name: 'Food & Beverage', type: 'expense', icon: 'utensils', color: '#7C6A4A' },
  { name: 'Shopping', type: 'expense', icon: 'shopping-bag', color: '#8A5F52' },
  { name: 'Transport', type: 'expense', icon: 'car', color: '#4F6470' },
  { name: 'Entertainment', type: 'expense', icon: 'film', color: '#5B6F5A' },
  { name: 'Bills', type: 'expense', icon: 'receipt', color: '#2C4A3A' },
  { name: 'Health', type: 'expense', icon: 'heart-pulse', color: '#A05C57' },
  { name: 'Education', type: 'expense', icon: 'graduation-cap', color: '#4F6470' },
  { name: 'Groceries', type: 'expense', icon: 'shopping-cart', color: '#6B7C58' },
  { name: 'Other', type: 'expense', icon: 'circle-ellipsis', color: '#8B8F7F' },
];

export const CATEGORY_COLORS = [
  '#2C4A3A',
  '#5B6F5A',
  '#7C6A4A',
  '#A9B9A0',
  '#8A5F52',
  '#4F6470',
  '#A05C57',
  '#6B7C58',
  '#8B8F7F',
] as const;

export const CATEGORY_ICONS = [
  'utensils',
  'shopping-bag',
  'shopping-cart',
  'car',
  'film',
  'receipt',
  'heart-pulse',
  'graduation-cap',
  'wallet',
  'briefcase',
  'trending-up',
  'gift',
  'home',
  'plane',
  'coffee',
  'circle-ellipsis',
] as const;
