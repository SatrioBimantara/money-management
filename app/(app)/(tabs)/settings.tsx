import { useRouter } from 'expo-router';
import {
  ChevronRight,
  CircleHelp,
  Info,
  LogOut,
  Moon,
  ShieldCheck,
  SlidersHorizontal,
  UserRound,
  Users,
} from 'lucide-react-native';
import React from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { Card } from '@/components/ui/Card';
import { Divider, Screen } from '@/components/ui/Screen';
import { SettingsRow } from '@/components/ui/SettingsRow';
import { useToast } from '@/components/ui/ToastProvider';
import { useAuth } from '@/contexts/AuthProvider';
import { useMembers } from '@/hooks/useData';
import { APP_VERSION, APP_TAGLINE } from '@/lib/constants';
import { toUserMessage } from '@/lib/errors';
import { spacing, useTheme } from '@/theme';

export default function SettingsScreen() {
  const router = useRouter();
  const { colors, mode } = useTheme();
  const { profile, user, membership, signOut } = useAuth();
  const { showToast } = useToast();
  const members = useMembers(membership?.space.id);

  const name = profile?.display_name ?? user?.email?.split('@')[0] ?? 'You';

  const confirmSignOut = () => {
    Alert.alert('Sign out of Fintrack?', 'Your data stays safely in your shared space.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: () => {
          void signOut()
            .then(() => router.replace('/(auth)/welcome'))
            .catch((error) => showToast(toUserMessage(error), 'error'));
        },
      },
    ]);
  };

  const themeLabel = mode === 'system' ? 'System' : mode === 'dark' ? 'Dark' : 'Light';

  return (
    <Screen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.header}>
          <AppText variant="h1">Settings</AppText>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open your profile"
          onPress={() => router.push('/(app)/settings/profile')}
          style={({ pressed }) => [
            styles.profileCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              opacity: pressed ? 0.75 : 1,
            },
          ]}
        >
          <Avatar name={name} seed={user?.id ?? name} size={52} />
          <View style={{ flex: 1 }}>
            <AppText variant="h3">{name}</AppText>
            <AppText variant="caption" color={colors.muted}>
              {user?.email ?? 'Signed in'}
            </AppText>
            <View style={[styles.spacePill, { backgroundColor: colors.primarySoft }]}>
              <Users size={10} color={colors.primary} strokeWidth={1.8} />
              <AppText variant="caption" color={colors.primary} style={{ fontSize: 9.5 }}>
                {membership?.space.name ?? 'Shared space'}
              </AppText>
            </View>
          </View>
          <ChevronRight size={18} color={colors.faint} strokeWidth={1.6} />
        </Pressable>

        <AppText variant="overline" color={colors.muted} style={styles.sectionLabel}>
          Account
        </AppText>
        <Card padded={false}>
          <SettingsRow
            icon={<UserRound size={17} color={colors.primary} strokeWidth={1.6} />}
            title="Account Settings"
            subtitle="Name, email, and personal details"
            onPress={() => router.push('/(app)/settings/account')}
          />
          <Divider inset={62} />
          <SettingsRow
            icon={<Users size={17} color={colors.primary} strokeWidth={1.6} />}
            title="Shared Space"
            subtitle={
              membership
                ? `${membership.space.name} · ${members.data?.length ?? 1} member${(members.data?.length ?? 1) === 1 ? '' : 's'}`
                : undefined
            }
            onPress={() => router.push('/(app)/space')}
          />
        </Card>

        <AppText variant="overline" color={colors.muted} style={styles.sectionLabel}>
          Preferences
        </AppText>
        <Card padded={false}>
          <SettingsRow
            icon={<Moon size={17} color={colors.primary} strokeWidth={1.6} />}
            title="Appearance"
            subtitle={`Light, dark, or system · ${themeLabel}`}
            onPress={() => router.push('/(app)/settings/appearance')}
          />
          <Divider inset={62} />
          <SettingsRow
            icon={<ShieldCheck size={17} color={colors.primary} strokeWidth={1.6} />}
            title="Security"
            subtitle="Password and active sessions"
            onPress={() => router.push('/(app)/settings/security')}
          />
          <Divider inset={62} />
          <SettingsRow
            icon={<SlidersHorizontal size={17} color={colors.primary} strokeWidth={1.6} />}
            title="Currency"
            subtitle="Indonesian Rupiah (IDR)"
            right={
              <View style={[styles.fixedPill, { backgroundColor: colors.surfaceMuted }]}>
                <AppText variant="caption" color={colors.muted} style={{ fontSize: 9.5 }}>
                  Fixed
                </AppText>
              </View>
            }
            showChevron={false}
          />
        </Card>

        <AppText variant="overline" color={colors.muted} style={styles.sectionLabel}>
          Support
        </AppText>
        <Card padded={false}>
          <SettingsRow
            icon={<CircleHelp size={17} color={colors.primary} strokeWidth={1.6} />}
            title="Help & Support"
            subtitle="Answers and contact"
            onPress={() => router.push('/(app)/settings/help')}
          />
          <Divider inset={62} />
          <SettingsRow
            icon={<Info size={17} color={colors.primary} strokeWidth={1.6} />}
            title="About Fintrack"
            subtitle={`Version ${APP_VERSION}`}
            onPress={() => router.push('/(app)/settings/about')}
          />
        </Card>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Log out"
          onPress={confirmSignOut}
          style={({ pressed }) => [
            styles.logout,
            {
              backgroundColor: colors.dangerSoft,
              opacity: pressed ? 0.75 : 1,
            },
          ]}
        >
          <LogOut size={16} color={colors.danger} strokeWidth={1.7} />
          <AppText variant="label" color={colors.danger}>
            Logout
          </AppText>
        </Pressable>

        <View style={styles.footer}>
          <AppText variant="caption" color={colors.faint} align="center">
            Fintrack · {APP_TAGLINE}
          </AppText>
          <AppText variant="caption" color={colors.faint} align="center" style={{ fontSize: 10 }}>
            Shared visibility. Individual ownership.
          </AppText>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: 110,
  },
  header: {
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 20,
    padding: spacing.md,
  },
  spacePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    alignSelf: 'flex-start',
    marginTop: 5,
  },
  sectionLabel: {
    marginTop: spacing.xl,
    marginBottom: 8,
    marginLeft: 2,
    fontSize: 9.5,
  },
  fixedPill: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  logout: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 48,
    borderRadius: 14,
    marginTop: spacing.xl,
  },
  footer: {
    marginTop: spacing.xl,
    gap: 3,
  },
});
