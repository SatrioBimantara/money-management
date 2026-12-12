import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { BrandLockup } from '@/components/brand/Brand';
import { AppText } from '@/components/ui/AppText';
import { useTheme } from '@/theme';

export function BootScreen() {
  const { colors } = useTheme();
  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <BrandLockup size="md" centered />
      <ActivityIndicator
        size="small"
        color={colors.primary}
        style={{ marginTop: 28 }}
      />
      <AppText variant="caption" color={colors.muted} style={{ marginTop: 12 }}>
        Preparing your ledger
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
