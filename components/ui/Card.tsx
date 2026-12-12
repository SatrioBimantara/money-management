import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { radius, shadows, spacing, useTheme } from '@/theme';

interface CardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
  elevated?: boolean;
  variant?: 'surface' | 'muted' | 'primary';
}

export function Card({
  children,
  style,
  padded = true,
  elevated = false,
  variant = 'surface',
}: CardProps) {
  const { colors, scheme } = useTheme();
  const backgroundColor =
    variant === 'primary'
      ? colors.primary
      : variant === 'muted'
        ? colors.surfaceMuted
        : colors.surface;

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor,
          borderColor: variant === 'primary' ? colors.primary : colors.border,
        },
        padded ? styles.padded : null,
        elevated && scheme === 'light' ? shadows.card : null,
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  padded: {
    padding: spacing.md + 2,
  },
});
