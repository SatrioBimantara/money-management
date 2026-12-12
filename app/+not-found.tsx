import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Compass, Home } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { BrandLockup } from '@/components/brand/Brand';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { spacing, useTheme } from '@/theme';

export default function NotFoundScreen() {
  const router = useRouter();
  const { colors } = useTheme();

  return (
    <Screen edges={['top', 'bottom']}>
      <StatusBar style="auto" />
      <View style={styles.content}>
        <BrandLockup size="sm" centered />
        <View style={[styles.iconWrap, { backgroundColor: colors.surfaceMuted }]}>
          <Compass size={28} color={colors.primary} strokeWidth={1.5} />
        </View>
        <AppText variant="h1" align="center" style={{ marginTop: spacing.lg }}>
          This page is{'\n'}not on the ledger.
        </AppText>
        <AppText variant="body" align="center" color={colors.muted} style={styles.message}>
          The route you opened does not exist. Return to the overview and continue from
          there.
        </AppText>
        <Button
          label="Back to Fintrack"
          onPress={() => router.replace('/')}
          icon={<Home size={16} color={colors.onPrimary} strokeWidth={1.7} />}
          style={{ marginTop: spacing.xxl, alignSelf: 'stretch' }}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  iconWrap: {
    width: 70,
    height: 70,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xxl,
  },
  message: {
    marginTop: 8,
    maxWidth: 300,
  },
});
