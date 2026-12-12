import { ExternalLink, Terminal } from 'lucide-react-native';
import * as Linking from 'expo-linking';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { BrandLockup } from '@/components/brand/Brand';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ScreenScroll } from '@/components/ui/Screen';
import { radius, spacing, useTheme } from '@/theme';

const STEPS = [
  'Create a Supabase project.',
  'Run the SQL migrations in supabase/migrations, then deploy the optional send-invitation function.',
  'Copy .env.example to .env and add your project URL and anon key.',
  'Restart Expo or rebuild the APK so the variables are embedded.',
];

export default function SetupScreen() {
  const { colors } = useTheme();
  return (
    <ScreenScroll contentContainerStyle={{ paddingHorizontal: spacing.lg }}>
      <View style={{ paddingTop: spacing.xxl }}>
        <BrandLockup size="md" />
      </View>
      <AppText variant="h1" style={{ marginTop: spacing.xxl }}>
        One step before{'\n'}your first entry.
      </AppText>
      <AppText variant="body" color={colors.muted} style={{ marginTop: 10, maxWidth: 330 }}>
        This build has not been linked to a Supabase project yet. Fintrack does not ship
        with shared or embedded credentials.
      </AppText>

      <Card style={{ marginTop: spacing.xl }} elevated>
        <View style={styles.cardTitle}>
          <Terminal size={17} color={colors.primary} strokeWidth={1.7} />
          <AppText variant="title">Required environment</AppText>
        </View>
        <View
          style={[
            styles.code,
            { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
          ]}
        >
          <AppText style={{ fontFamily: 'monospace', fontSize: 11.5, color: colors.inkSoft }}>
            EXPO_PUBLIC_SUPABASE_URL{'\n'}EXPO_PUBLIC_SUPABASE_ANON_KEY
          </AppText>
        </View>
        <AppText variant="caption" color={colors.muted} style={{ marginTop: 10 }}>
          Use only the anon (publishable) key. Never place a service_role key in the mobile
          app.
        </AppText>
      </Card>

      <Card style={{ marginTop: spacing.md }}>
        <AppText variant="overline" color={colors.muted}>
          Setup checklist
        </AppText>
        <View style={{ marginTop: spacing.sm, gap: 10 }}>
          {STEPS.map((step, index) => (
            <View key={step} style={styles.step}>
              <View style={[styles.stepNumber, { backgroundColor: colors.primarySoft }]}>
                <AppText
                  variant="label"
                  color={colors.primary}
                  style={{ fontSize: 11 }}
                >
                  {index + 1}
                </AppText>
              </View>
              <AppText variant="body" color={colors.inkSoft} style={{ flex: 1 }}>
                {step}
              </AppText>
            </View>
          ))}
        </View>
      </Card>

      <Button
        label="Open Supabase dashboard"
        variant="primary"
        style={{ marginTop: spacing.xl }}
        icon={<ExternalLink size={16} color={colors.onPrimary} strokeWidth={1.8} />}
        onPress={() => {
          void Linking.openURL('https://supabase.com/dashboard');
        }}
      />
      <AppText
        variant="caption"
        color={colors.muted}
        align="center"
        style={{ marginTop: 14, paddingHorizontal: spacing.lg }}
      >
        Full setup, migration, testing, and build instructions are in README.md.
      </AppText>
    </ScreenScroll>
  );
}

const styles = StyleSheet.create({
  cardTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  code: {
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 12,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  stepNumber: {
    width: 22,
    height: 22,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
});
