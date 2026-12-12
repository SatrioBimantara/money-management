import * as Linking from 'expo-linking';
import {
  Check,
  Database,
  Heart,
  Lock,
  Mail,
  ShieldCheck,
  Smartphone,
  Wallet,
} from 'lucide-react-native';
import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { BrandLockup } from '@/components/brand/Brand';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ScreenHeader } from '@/components/ui/Headers';
import { Divider, ScreenScroll } from '@/components/ui/Screen';
import { useToast } from '@/components/ui/ToastProvider';
import { APP_NAME, APP_TAGLINE, APP_VERSION, SUPPORT_EMAIL } from '@/lib/constants';
import { spacing, useTheme } from '@/theme';

const PRINCIPLES = [
  {
    icon: Wallet,
    title: 'Individual ownership',
    body: 'Every transaction belongs to the person who created it. Shared members can read it, never edit or delete it.',
  },
  {
    icon: Lock,
    title: 'Database-enforced privacy',
    body: 'Row-level security verifies membership and ownership on every query. Hiding a button is never the protection.',
  },
  {
    icon: Mail,
    title: 'Invitation-only access',
    body: 'New accounts require an unexpired, single-use invitation that matches their email address.',
  },
];

export default function AboutScreen() {
  const { colors } = useTheme();
  const { showToast } = useToast();

  const emailSupport = async () => {
    const url = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(`${APP_NAME} ${APP_VERSION}`)}`;
    try {
      const supported = await Linking.canOpenURL(url);
      if (!supported) {
        showToast('No email app is available on this device.', 'error');
        return;
      }
      await Linking.openURL(url);
    } catch {
      showToast('The email app could not be opened.', 'error');
    }
  };

  return (
    <ScreenScroll contentContainerStyle={{ paddingHorizontal: spacing.lg }}>
      <ScreenHeader title="About Fintrack" subtitle={`Version ${APP_VERSION}`} />

      <View style={styles.brandBlock}>
        <BrandLockup size="md" centered />
        <AppText variant="displayItalic" align="center" color={colors.muted} style={styles.tagline}>
          {APP_TAGLINE}
        </AppText>
      </View>

      <Card style={{ marginTop: spacing.lg }}>
        <AppText variant="body" color={colors.inkSoft}>
          Fintrack is a private finance ledger for two people. It keeps every transaction
          attributable to its owner while giving both members a complete, live view of the
          shared space.
        </AppText>
        <View style={styles.builtRow}>
          <View style={[styles.dot, { backgroundColor: colors.sage }]} />
          <AppText variant="caption" color={colors.muted} style={{ flex: 1 }}>
            Built for Android with React Native, Expo, TypeScript, and Supabase.
          </AppText>
        </View>
      </Card>

      <AppText variant="overline" color={colors.muted} style={styles.section}>
        What guides the product
      </AppText>
      <Card padded={false}>
        {PRINCIPLES.map((principle, index) => {
          const Icon = principle.icon;
          return (
            <View key={principle.title}>
              <View style={styles.principleRow}>
                <View style={[styles.principleIcon, { backgroundColor: colors.primarySoft }]}>
                  <Icon size={17} color={colors.primary} strokeWidth={1.6} />
                </View>
                <View style={{ flex: 1 }}>
                  <AppText variant="bodyMedium">{principle.title}</AppText>
                  <AppText variant="caption" color={colors.muted} style={{ marginTop: 2 }}>
                    {principle.body}
                  </AppText>
                </View>
              </View>
              {index < PRINCIPLES.length - 1 ? <Divider inset={62} /> : null}
            </View>
          );
        })}
      </Card>

      <AppText variant="overline" color={colors.muted} style={styles.section}>
        App information
      </AppText>
      <Card padded={false}>
        <View style={styles.metaRow}>
          <AppText variant="caption" color={colors.muted}>
            Application
          </AppText>
          <AppText variant="bodyMedium">{APP_NAME}</AppText>
        </View>
        <Divider inset={spacing.md} />
        <View style={styles.metaRow}>
          <AppText variant="caption" color={colors.muted}>
            Version
          </AppText>
          <AppText variant="bodyMedium">{APP_VERSION}</AppText>
        </View>
        <Divider inset={spacing.md} />
        <View style={styles.metaRow}>
          <AppText variant="caption" color={colors.muted}>
            Platform
          </AppText>
          <View style={styles.valueRow}>
            <Smartphone size={14} color={colors.muted} strokeWidth={1.6} />
            <AppText variant="bodyMedium">
              {Platform.OS === 'android' ? 'Android' : Platform.OS === 'ios' ? 'iOS' : 'Web'}
            </AppText>
          </View>
        </View>
        <Divider inset={spacing.md} />
        <View style={styles.metaRow}>
          <AppText variant="caption" color={colors.muted}>
            Currency
          </AppText>
          <View style={styles.valueRow}>
            <Wallet size={14} color={colors.muted} strokeWidth={1.6} />
            <AppText variant="bodyMedium">IDR · Rupiah</AppText>
          </View>
        </View>
        <Divider inset={spacing.md} />
        <View style={styles.metaRow}>
          <AppText variant="caption" color={colors.muted}>
            Data layer
          </AppText>
          <View style={styles.valueRow}>
            <Database size={14} color={colors.muted} strokeWidth={1.6} />
            <AppText variant="bodyMedium">Supabase</AppText>
          </View>
        </View>
        <Divider inset={spacing.md} />
        <View style={styles.metaRow}>
          <AppText variant="caption" color={colors.muted}>
            Package
          </AppText>
          <AppText variant="bodyMedium">com.fintrack.app</AppText>
        </View>
      </Card>

      <Card style={{ marginTop: spacing.md }} variant="muted">
        <View style={styles.securityRow}>
          <ShieldCheck size={18} color={colors.primary} strokeWidth={1.6} />
          <View style={{ flex: 1 }}>
            <AppText variant="bodyMedium">Security posture</AppText>
            <View style={{ marginTop: 6, gap: 5 }}>
              {[
                'No service_role key in the mobile app',
                'Row-level security on every financial table',
                'Password reset through Supabase Auth',
                'No real financial seed data in production',
              ].map((line) => (
                <View key={line} style={styles.checkRow}>
                  <Check size={12} color={colors.success} strokeWidth={2.2} />
                  <AppText variant="caption" color={colors.muted} style={{ flex: 1 }}>
                    {line}
                  </AppText>
                </View>
              ))}
            </View>
          </View>
        </View>
      </Card>

      <Button
        label="Contact support"
        variant="secondary"
        onPress={() => void emailSupport()}
        icon={<Mail size={16} color={colors.ink} strokeWidth={1.7} />}
        style={{ marginTop: spacing.xl }}
      />

      <View style={styles.footer}>
        <View style={styles.footerLine}>
          <Heart size={13} color={colors.accent} strokeWidth={1.7} />
          <AppText variant="caption" color={colors.faint}>
            Made for Bim and Via
          </AppText>
        </View>
        <AppText variant="caption" color={colors.faint} align="center">
          Fintrack keeps shared visibility and individual ownership in balance.
        </AppText>
      </View>
    </ScreenScroll>
  );
}

const styles = StyleSheet.create({
  brandBlock: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
  tagline: {
    fontSize: 21,
    lineHeight: 28,
    marginTop: spacing.md,
  },
  builtRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    marginTop: spacing.md,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    marginTop: 6,
  },
  section: {
    marginTop: spacing.xl,
    marginBottom: 8,
    marginLeft: 2,
    fontSize: 9.5,
  },
  principleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: spacing.md,
  },
  principleIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: spacing.md,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  securityRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  footer: {
    marginTop: spacing.xl,
    gap: 5,
  },
  footerLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
});
