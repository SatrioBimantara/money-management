import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ArrowRight } from 'lucide-react-native';
import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { BrandLockup } from '@/components/brand/Brand';
import { MountainWaves } from '@/components/brand/MountainWaves';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { spacing, useTheme } from '@/theme';

export default function WelcomeScreen() {
  const router = useRouter();
  const { colors, scheme } = useTheme();
  const fade = useRef(new Animated.Value(0)).current;
  const rise = useRef(new Animated.Value(16)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 700, useNativeDriver: true }),
      Animated.timing(rise, { toValue: 0, duration: 700, useNativeDriver: true }),
    ]).start();
  }, [fade, rise]);

  return (
    <Screen backgroundColor={colors.background}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <MountainWaves scheme={scheme} />
      <Animated.View
        style={[
          styles.content,
          { opacity: fade, transform: [{ translateY: rise }] },
        ]}
      >
        <View style={styles.hero}>
          <BrandLockup size="lg" centered />
          <AppText
            variant="displayItalic"
            align="center"
            color={colors.muted}
            style={{ marginTop: spacing.xxl, maxWidth: 300, fontSize: 24, lineHeight: 31 }}
          >
            A personal finance app for you and your partner, with shared insight and
            complete control.
          </AppText>
        </View>

        <View style={styles.footer}>
          <Button
            label="Create your account"
            onPress={() => router.push('/(auth)/register')}
            iconRight={<ArrowRight size={16} color={colors.onPrimary} strokeWidth={1.8} />}
          />
          <Button
            label="I already have an account"
            variant="secondary"
            onPress={() => router.push('/(auth)/login')}
            style={{ marginTop: 10, backgroundColor: colors.surface }}
          />
          <AppText
            variant="caption"
            align="center"
            color={colors.muted}
            style={{ marginTop: 16 }}
          >
            Registration is invitation-only and secured by your shared space.
          </AppText>
        </View>
      </Animated.View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.huge,
    paddingBottom: spacing.xxl,
  },
  hero: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 120,
  },
  footer: {
    zIndex: 2,
  },
});
