import { useRouter } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { Copy, KeyRound, LogOut, Pencil, ShieldAlert, UserRound } from 'lucide-react-native';
import React from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ScreenHeader } from '@/components/ui/Headers';
import { Divider, ScreenScroll } from '@/components/ui/Screen';
import { SettingsRow } from '@/components/ui/SettingsRow';
import { useToast } from '@/components/ui/ToastProvider';
import { useAuth } from '@/contexts/AuthProvider';
import { formatDateLong } from '@/lib/date';
import { toUserMessage } from '@/lib/errors';
import { signOutEverywhere } from '@/services/auth';
import { spacing, useTheme } from '@/theme';

export default function AccountScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { user, profile, membership, signOut } = useAuth();
  const { showToast } = useToast();

  const copyId = async () => {
    if (!user?.id) return;
    await Clipboard.setStringAsync(user.id);
    showToast('User ID copied', 'info');
  };

  const confirmGlobalSignOut = () => {
    Alert.alert(
      'Sign out on all devices?',
      'Every active session for this account will be revoked, including this one.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign out everywhere',
          style: 'destructive',
          onPress: () => {
            void signOutEverywhere()
              .then(() => router.replace('/(auth)/welcome'))
              .catch((error) => showToast(toUserMessage(error), 'error'));
          },
        },
      ],
    );
  };

  return (
    <ScreenScroll contentContainerStyle={{ paddingHorizontal: spacing.lg }}>
      <ScreenHeader title="Account Settings" subtitle="Your personal account record" />

      <Card padded={false}>
        <SettingsRow
          icon={<UserRound size={17} color={colors.primary} strokeWidth={1.6} />}
          title="Display name"
          subtitle={profile?.display_name ?? 'Not set'}
          onPress={() => router.push('/(app)/settings/profile')}
          right={<Pencil size={14} color={colors.faint} strokeWidth={1.6} />}
        />
        <Divider inset={62} />
        <SettingsRow
          icon={<UserRound size={17} color={colors.primary} strokeWidth={1.6} />}
          title="Email address"
          subtitle={user?.email ?? '—'}
          showChevron={false}
          right={
            <View style={[styles.pill, { backgroundColor: colors.surfaceMuted }]}>
              <AppText variant="caption" color={colors.muted} style={{ fontSize: 9 }}>
                Sign-in email
              </AppText>
            </View>
          }
        />
        <Divider inset={62} />
        <SettingsRow
          icon={<UserRound size={17} color={colors.primary} strokeWidth={1.6} />}
          title="Shared space"
          subtitle={membership?.space.name}
          showChevron={false}
        />
        <Divider inset={62} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Copy user ID"
          onPress={() => void copyId()}
          style={styles.idRow}
        >
          <View style={{ flex: 1 }}>
            <AppText variant="caption" color={colors.muted}>
              Account ID
            </AppText>
            <AppText style={{ fontFamily: 'monospace', fontSize: 11, color: colors.inkSoft, marginTop: 2 }}>
              {user?.id}
            </AppText>
          </View>
          <Copy size={14} color={colors.muted} strokeWidth={1.6} />
        </Pressable>
      </Card>

      <View style={styles.metaRow}>
        <AppText variant="caption" color={colors.faint}>
          Member since{' '}
          {user?.created_at ? formatDateLong(user.created_at.slice(0, 10)) : '—'}
        </AppText>
        <AppText variant="caption" color={colors.faint}>
          IDR · Indonesia
        </AppText>
      </View>

      <AppText variant="overline" color={colors.muted} style={styles.section}>
        Access & security
      </AppText>
      <Card padded={false}>
        <SettingsRow
          icon={<KeyRound size={17} color={colors.primary} strokeWidth={1.6} />}
          title="Change password"
          subtitle="Update the password for this account"
          onPress={() => router.push('/(app)/settings/security')}
        />
        <Divider inset={62} />
        <SettingsRow
          icon={<ShieldAlert size={17} color={colors.danger} strokeWidth={1.6} />}
          title="Sign out on all devices"
          subtitle="Revoke every active session"
          onPress={confirmGlobalSignOut}
          danger
          showChevron={false}
        />
      </Card>

      <Button
        label="Log out of this device"
        variant="secondary"
        onPress={() => {
          void signOut()
            .then(() => router.replace('/(auth)/welcome'))
            .catch((error) => showToast(toUserMessage(error), 'error'));
        }}
        icon={<LogOut size={16} color={colors.ink} strokeWidth={1.7} />}
        style={{ marginTop: spacing.xl }}
      />

      <AppText variant="caption" color={colors.faint} align="center" style={{ marginTop: spacing.lg }}>
        Email changes are intentionally not available in this release. Contact support if
        you need to move an invitation to a different address.
      </AppText>
    </ScreenScroll>
  );
}

const styles = StyleSheet.create({
  pill: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  idRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 14,
    paddingHorizontal: spacing.md,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
    paddingHorizontal: 2,
  },
  section: {
    marginTop: spacing.xl,
    marginBottom: 8,
    fontSize: 9.5,
  },
});
