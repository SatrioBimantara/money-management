import { ChevronRight } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { spacing, useTheme } from '@/theme';

import { AppText } from './AppText';

interface SettingsRowProps {
  icon?: React.ReactNode;
  title: string;
  subtitle?: string;
  onPress?: () => void;
  right?: React.ReactNode;
  danger?: boolean;
  showChevron?: boolean;
  disabled?: boolean;
}

export function SettingsRow({
  icon,
  title,
  subtitle,
  onPress,
  right,
  danger = false,
  showChevron = true,
  disabled = false,
}: SettingsRowProps) {
  const { colors } = useTheme();
  const content = (
    <>
      {icon ? (
        <View style={[styles.iconWrap, { backgroundColor: colors.surfaceMuted }]}>
          {icon}
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <AppText
          variant="bodyMedium"
          color={danger ? colors.danger : colors.ink}
          numberOfLines={1}
        >
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" color={colors.muted} numberOfLines={2} style={{ marginTop: 2 }}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {right}
      {showChevron ? (
        <ChevronRight size={17} color={colors.faint} strokeWidth={1.6} />
      ) : null}
    </>
  );

  if (!onPress) {
    return (
      <View style={[styles.row, disabled ? { opacity: 0.5 } : null]}>
        {content}
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={subtitle}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.row,
        {
          opacity: disabled ? 0.5 : pressed ? 0.65 : 1,
        },
      ]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
    paddingHorizontal: spacing.md,
    minHeight: 58,
  },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
