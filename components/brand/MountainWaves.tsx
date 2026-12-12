import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '@/theme';

export function MountainWaves({
  style,
  scheme,
}: {
  style?: StyleProp<ViewStyle>;
  scheme?: 'light' | 'dark';
}) {
  const { scheme: current } = useTheme();
  const resolved = scheme ?? current;
  const dark = resolved === 'dark';
  return (
    <View pointerEvents="none" style={[styles.wrapper, style]}>
      <Svg width="100%" height="100%" viewBox="0 0 400 320" preserveAspectRatio="xMidYMax slice">
        <Path
          d="M0 236 C 60 208, 112 184, 168 196 C 232 210, 274 256, 340 238 C 366 232, 386 222, 400 210 L 400 320 L 0 320 Z"
          fill={dark ? '#1A241C' : '#DDE3D3'}
        />
        <Path
          d="M0 264 C 50 236, 112 220, 164 232 C 228 248, 286 290, 344 268 C 366 260, 384 248, 400 240 L 400 320 L 0 320 Z"
          fill={dark ? '#223026' : '#AEBFA3'}
        />
        <Path
          d="M0 296 C 64 266, 120 250, 176 264 C 238 280, 300 316, 354 294 C 372 286, 388 276, 400 268 L 400 320 L 0 320 Z"
          fill={dark ? '#2A3C2F' : '#2C4A3A'}
        />
        <Path
          d="M0 282 C 55 256, 112 242, 168 256 C 232 272, 292 306, 350 286 C 368 280, 386 270, 400 262"
          stroke={dark ? '#C9DBBF' : '#F6F2E8'}
          strokeWidth="1"
          fill="none"
          opacity="0.32"
        />
        <Path
          d="M0 306 C 60 280, 124 266, 180 280 C 240 295, 298 326, 358 306 C 374 301, 390 292, 400 286"
          stroke={dark ? '#C9DBBF' : '#F6F2E8'}
          strokeWidth="0.8"
          fill="none"
          opacity="0.2"
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 320,
  },
});
