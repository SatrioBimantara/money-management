import React from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { radius, spacing, useTheme } from '@/theme';

import { AppText } from './AppText';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  icon?: React.ReactNode;
}

interface SegmentedControlProps<T extends string> {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  variant?: 'filled' | 'soft';
  style?: StyleProp<ViewStyle>;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  variant = 'soft',
  style,
}: SegmentedControlProps<T>) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
        style,
      ]}
    >
      {options.map((option) => {
        const selected = option.value === value;
        const background = selected
          ? variant === 'filled'
            ? colors.primary
            : colors.surfaceRaised
          : 'transparent';
        const textColor = selected
          ? variant === 'filled'
            ? colors.onPrimary
            : colors.ink
          : colors.muted;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityLabel={option.label}
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            style={({ pressed }) => [
              styles.segment,
              {
                backgroundColor: background,
                opacity: pressed ? 0.8 : 1,
                shadowColor: selected && variant === 'soft' ? '#1F2A1F' : 'transparent',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: selected && variant === 'soft' ? 0.08 : 0,
                shadowRadius: 6,
                elevation: selected && variant === 'soft' ? 1 : 0,
              },
            ]}
          >
            {option.icon}
            <AppText
              variant="label"
              style={{ color: textColor, fontSize: 12.5 }}
              numberOfLines={1}
            >
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress: () => void;
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function Chip({ label, selected = false, onPress, icon, style }: ChipProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: selected ? colors.primary : colors.surface,
          borderColor: selected ? colors.primary : colors.border,
          opacity: pressed ? 0.8 : 1,
        },
        style,
      ]}
    >
      {icon}
      <AppText
        variant="label"
        style={{ color: selected ? colors.onPrimary : colors.inkSoft, fontSize: 12.5 }}
      >
        {label}
      </AppText>
    </Pressable>
  );
}

export function Badge({
  label,
  color,
  backgroundColor,
}: {
  label: string;
  color?: string;
  backgroundColor?: string;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: backgroundColor ?? colors.primarySoft },
      ]}
    >
      <AppText
        variant="overline"
        style={{ color: color ?? colors.primary, letterSpacing: 1, fontSize: 9 }}
      >
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 4,
    gap: 3,
  },
  segment: {
    flex: 1,
    height: 38,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
    paddingHorizontal: 13,
    height: 36,
  },
  badge: {
    borderRadius: radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 4,
    alignSelf: 'flex-start',
  },
});
