import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { radius, spacing, useTheme } from '@/theme';

import { AppText } from './AppText';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'inverted';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: React.ReactNode;
  iconRight?: React.ReactNode;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  iconRight,
  loading = false,
  disabled = false,
  fullWidth = true,
  style,
  accessibilityHint,
}: ButtonProps) {
  const { colors } = useTheme();

  const palette = {
    primary: {
      background: colors.primary,
      border: colors.primary,
      text: colors.onPrimary,
    },
    secondary: {
      background: 'transparent',
      border: colors.borderStrong,
      text: colors.ink,
    },
    ghost: {
      background: 'transparent',
      border: 'transparent',
      text: colors.primary,
    },
    danger: {
      background: colors.danger,
      border: colors.danger,
      text: '#FFF7F5',
    },
    inverted: {
      background: colors.onPrimary,
      border: colors.onPrimary,
      text: colors.primaryDeep,
    },
  }[variant];

  const height = size === 'lg' ? 54 : size === 'sm' ? 38 : 47;
  const inactive = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      onPress={onPress}
      disabled={inactive}
      style={({ pressed }) => [
        styles.base,
        {
          height,
          backgroundColor: palette.background,
          borderColor: palette.border,
          opacity: inactive ? 0.55 : pressed ? 0.82 : 1,
          transform: [{ scale: pressed && !inactive ? 0.994 : 1 }],
        },
        fullWidth ? styles.fullWidth : null,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={palette.text} />
      ) : (
        <View style={styles.content}>
          {icon}
          <AppText
            variant={size === 'sm' ? 'label' : 'title'}
            style={{ color: palette.text, fontSize: size === 'sm' ? 13 : 15 }}
            numberOfLines={1}
          >
            {label}
          </AppText>
          {iconRight}
        </View>
      )}
    </Pressable>
  );
}

interface TextButtonProps {
  label: string;
  onPress: () => void;
  color?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function TextButton({ label, onPress, color, disabled, style }: TextButtonProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      disabled={disabled}
      hitSlop={8}
      style={({ pressed }) => [
        styles.textButton,
        { opacity: disabled ? 0.45 : pressed ? 0.6 : 1 },
        style,
      ]}
    >
      <AppText variant="label" color={color ?? colors.primary} style={{ fontSize: 13.5 }}>
        {label}
      </AppText>
    </Pressable>
  );
}

interface IconButtonProps {
  icon: React.ReactNode;
  onPress: () => void;
  accessibilityLabel: string;
  variant?: 'plain' | 'bordered' | 'filled';
  size?: number;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
}

export function IconButton({
  icon,
  onPress,
  accessibilityLabel,
  variant = 'bordered',
  size = 42,
  style,
  disabled,
}: IconButtonProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      disabled={disabled}
      hitSlop={6}
      style={({ pressed }) => [
        styles.iconButton,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor:
            variant === 'filled'
              ? colors.primary
              : variant === 'bordered'
                ? colors.surface
                : 'transparent',
          borderWidth: variant === 'bordered' ? StyleSheet.hairlineWidth : 0,
          borderColor: colors.border,
          opacity: disabled ? 0.45 : pressed ? 0.65 : 1,
        },
        style,
      ]}
    >
      {icon}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  fullWidth: { alignSelf: 'stretch' },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },
  textButton: {
    paddingVertical: 4,
    alignSelf: 'flex-start',
  },
  iconButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
