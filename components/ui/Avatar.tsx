import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { avatarColorFor, getInitials } from '@/lib/format';
import { fonts, useTheme } from '@/theme';

import { AppText } from './AppText';

interface AvatarProps {
  name: string;
  seed?: string;
  size?: number;
  ring?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Avatar({ name, seed, size = 44, ring = false, style }: AvatarProps) {
  const { colors } = useTheme();
  const background = avatarColorFor(seed ?? name);
  return (
    <View
      accessibilityLabel={name}
      style={[
        styles.avatar,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: background,
          borderWidth: ring ? 2 : 0,
          borderColor: colors.surface,
        },
        style,
      ]}
    >
      <AppText
        style={{
          color: '#F7F4EA',
          fontFamily: fonts.sansSemiBold,
          fontSize: size * 0.36,
          letterSpacing: 0.2,
        }}
      >
        {getInitials(name)}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
