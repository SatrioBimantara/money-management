import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { fonts, useTheme } from '@/theme';

export function FintrackMark({
  size = 34,
  color,
  style,
}: {
  size?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const barColor = color ?? colors.primary;
  const barWidth = Math.max(3, size * 0.17);
  const gap = size * 0.10;
  return (
    <View
      accessibilityLabel="Fintrack logo"
      style={[
        {
          width: size,
          height: size,
          flexDirection: 'row',
          alignItems: 'flex-end',
          gap,
        },
        style,
      ]}
    >
      <View
        style={{
          width: barWidth,
          height: size * 0.48,
          backgroundColor: barColor,
          borderRadius: 1.5,
        }}
      />
      <View
        style={{
          width: barWidth,
          height: size * 0.7,
          backgroundColor: barColor,
          borderRadius: 1.5,
        }}
      />
      <View
        style={{
          width: barWidth,
          height: size,
          backgroundColor: barColor,
          borderRadius: 1.5,
        }}
      />
    </View>
  );
}

export function BrandLockup({
  size = 'md',
  color,
  subtitleColor,
  centered = false,
}: {
  size?: 'sm' | 'md' | 'lg';
  color?: string;
  subtitleColor?: string;
  centered?: boolean;
}) {
  const { colors } = useTheme();
  const scale = size === 'lg' ? 1 : size === 'sm' ? 0.62 : 0.82;
  return (
    <View style={{ alignItems: centered ? 'center' : 'flex-start' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 * scale }}>
        <FintrackMark size={44 * scale} color={color ?? colors.primary} />
        <AppText
          style={{
            fontFamily: fonts.display,
            fontSize: 38 * scale,
            lineHeight: 44 * scale,
            letterSpacing: -0.8,
            color: color ?? colors.ink,
          }}
        >
          Fintrack
        </AppText>
      </View>
      {size !== 'sm' ? (
        <AppText
          variant="caption"
          style={{
            color: subtitleColor ?? colors.muted,
            marginTop: 2,
            marginLeft: 2,
            fontSize: 12 * scale,
            letterSpacing: 0.3,
          }}
        >
          Track Today, Plan Tomorrow
        </AppText>
      ) : null}
    </View>
  );
}
