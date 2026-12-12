import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  ArrowRight,
  Check,
  Mail,
  ShieldCheck,
  Ticket,
  TriangleAlert,
  Users,
} from 'lucide-react-native';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { BrandLockup } from '@/components/brand/Brand';
import { MountainWaves } from '@/components/brand/MountainWaves';
import { AppText } from '@/components/ui/AppText';
import { BootScreen } from '@/components/ui/BootScreen';
import { Button, TextButton } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { useToast } from '@/components/ui/ToastProvider';
import { useAuth } from '@/contexts/AuthProvider';
import { useAcceptInvitation } from '@/hooks/useMutations';
import { toUserMessage } from '@/lib/errors';
import { isValidInviteToken } from '@/lib/invite';
import { radius, spacing, useTheme } from '@/theme';

export default function InvitationScreen() {
  const router = useRouter();
  const { colors, scheme } = useTheme();
  const { showToast } = useToast();
  const { token } = useLocalSearchParams<{ token: string }>();
  const { status, user, signOut, refreshIdentity } = useAuth();
  const acceptInvitation = useAcceptInvitation();
  const [error, setError] = useState<string | null>(null);

  const valid = typeof token === 'string' && isValidInviteToken(token);
  const normalized = valid ? token.toLowerCase() : null;

  if (status === 'unconfigured') return <Redirect href="/setup" />;
  if (status === 'loading') return <BootScreen />;

  const accept = async () => {
    if (!normalized) return;
    setError(null);
    try {
      await acceptInvitation.mutateAsync(normalized);
      await refreshIdentity();
      showToast('Invitation accepted');
      router.replace('/(app)/(tabs)');
    } catch (caught) {
      setError(toUserMessage(caught));
    }
  };

  return (
    <Screen backgroundColor={colors.background}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <MountainWaves scheme={scheme} style={{ opacity: 0.55 }} />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topRow}>
          <BrandLockup size="sm" />
          {status === 'signedOut' ? (
            <TextButton
              label="Sign in"
              onPress={() => router.push('/(auth)/login')}
              color={colors.muted}
            />
          ) : null}
        </View>

        {!valid ? (
          <View style={styles.center}>
            <View style={[styles.iconWrap, { backgroundColor: colors.dangerSoft }]}>
              <TriangleAlert size={26} color={colors.danger} strokeWidth={1.6} />
            </View>
            <AppText variant="h2" align="center" style={{ marginTop: spacing.lg }}>
              This invitation is incomplete.
            </AppText>
            <AppText
              variant="body"
              align="center"
              color={colors.muted}
              style={{ marginTop: 8, maxWidth: 310 }}
            >
              The link is missing a valid 64-character token. Ask your partner to create a
              fresh invitation from Settings → Shared Space.
            </AppText>
            <Button
              label="Go to Fintrack"
              onPress={() => router.replace('/')}
              style={{ marginTop: spacing.xxl, alignSelf: 'stretch' }}
            />
          </View>
        ) : status === 'signedOut' ? (
          <View style={styles.center}>
            <View style={[styles.iconWrap, { backgroundColor: colors.primarySoft }]}>
              <Ticket size={26} color={colors.primary} strokeWidth={1.5} />
            </View>
            <AppText variant="overline" color={colors.muted} style={{ marginTop: spacing.lg }}>
              Private invitation
            </AppText>
            <AppText variant="h1" align="center" style={{ marginTop: 6 }}>
              You have been{'\n'}invited.
            </AppText>
            <AppText
              variant="body"
              align="center"
              color={colors.muted}
              style={{ marginTop: 10, maxWidth: 310 }}
            >
              Sign in or create an account with the email address this invitation was sent
              to. The link is single-use and expires automatically.
            </AppText>

            <Card style={{ marginTop: spacing.xxl, alignSelf: 'stretch' }} elevated>
              <View style={styles.cardTitle}>
                <Users size={17} color={colors.primary} strokeWidth={1.7} />
                <AppText variant="title">What happens next</AppText>
              </View>
              <View style={{ marginTop: spacing.sm, gap: 7 }}>
                {[
                  'Sign in or register with the invited email address.',
                  'Accept the invitation on the next screen.',
                  'Both members share one ledger, with ownership preserved.',
                ].map((line) => (
                  <View key={line} style={styles.stepRow}>
                    <Check size={12} color={colors.success} strokeWidth={2.2} />
                    <AppText variant="caption" color={colors.muted} style={{ flex: 1 }}>
                      {line}
                    </AppText>
                  </View>
                ))}
              </View>
            </Card>

            <Button
              label="Sign in to accept"
              onPress={() =>
                router.push({
                  pathname: '/(auth)/login',
                  params: { invite: normalized ?? '' },
                })
              }
              size="lg"
              style={{ marginTop: spacing.xl, alignSelf: 'stretch' }}
              iconRight={<ArrowRight size={17} color={colors.onPrimary} strokeWidth={1.8} />}
            />
            <Button
              label="Create an account"
              variant="secondary"
              onPress={() =>
                router.push({
                  pathname: '/(auth)/register',
                  params: { invite: normalized ?? '' },
                })
              }
              style={{ marginTop: 10, alignSelf: 'stretch' }}
            />
            <TextButton
              label="Back to welcome"
              onPress={() => router.replace('/(auth)/welcome')}
              color={colors.muted}
              style={{ marginTop: spacing.lg, alignSelf: 'center' }}
            />

            <View style={styles.safeRow}>
              <ShieldCheck size={13} color={colors.faint} strokeWidth={1.6} />
              <AppText variant="caption" color={colors.faint} style={{ fontSize: 10.5 }}>
                The database verifies your email before granting access.
              </AppText>
            </View>
          </View>
        ) : status === 'error' ? (
          <View style={styles.center}>
            <View style={[styles.iconWrap, { backgroundColor: colors.dangerSoft }]}>
              <TriangleAlert size={26} color={colors.danger} strokeWidth={1.6} />
            </View>
            <AppText variant="h2" align="center" style={{ marginTop: spacing.lg }}>
              We could not load your account.
            </AppText>
            <AppText variant="body" align="center" color={colors.muted} style={{ marginTop: 8 }}>
              Check your connection and try again. Your invitation stays valid until it
              expires.
            </AppText>
            <Button
              label="Try again"
              onPress={() => void refreshIdentity()}
              style={{ marginTop: spacing.xl, alignSelf: 'stretch' }}
            />
            <Button
              label="Sign out"
              variant="secondary"
              onPress={() => void signOut()}
              style={{ marginTop: 10, alignSelf: 'stretch' }}
            />
          </View>
        ) : status === 'ready' ? (
          <View style={styles.center}>
            <View style={[styles.iconWrap, { backgroundColor: colors.primarySoft }]}>
              <Users size={26} color={colors.primary} strokeWidth={1.5} />
            </View>
            <AppText variant="h2" align="center" style={{ marginTop: spacing.lg }}>
              You are already in a shared space.
            </AppText>
            <AppText
              variant="body"
              align="center"
              color={colors.muted}
              style={{ marginTop: 8, maxWidth: 310 }}
            >
              Each Fintrack account belongs to one shared space. This invitation cannot be
              applied to your current account.
            </AppText>
            <Button
              label="Open Fintrack"
              onPress={() => router.replace('/(app)/(tabs)')}
              style={{ marginTop: spacing.xxl, alignSelf: 'stretch' }}
            />
          </View>
        ) : (
          <View style={styles.center}>
            <View style={[styles.iconWrap, { backgroundColor: colors.primarySoft }]}>
              <Ticket size={26} color={colors.primary} strokeWidth={1.5} />
            </View>
            <AppText variant="overline" color={colors.muted} style={{ marginTop: spacing.lg }}>
              Invitation for
            </AppText>
            <View style={styles.emailRow}>
              <Mail size={14} color={colors.primary} strokeWidth={1.6} />
              <AppText variant="bodyMedium" color={colors.primary}>
                {user?.email ?? 'your account'}
              </AppText>
            </View>
            <AppText variant="h1" align="center" style={{ marginTop: spacing.md }}>
              Join the shared{'\n'}ledger.
            </AppText>
            <AppText
              variant="body"
              align="center"
              color={colors.muted}
              style={{ marginTop: 10, maxWidth: 310 }}
            >
              Accepting adds you to your partner&apos;s space. You will see every
              transaction, while each entry stays owned by the person who created it.
            </AppText>

            {error ? (
              <View style={[styles.errorBanner, { backgroundColor: colors.dangerSoft }]}>
                <AppText variant="caption" color={colors.danger}>
                  {error}
                </AppText>
              </View>
            ) : null}

            <Card style={{ marginTop: spacing.xxl, alignSelf: 'stretch' }} elevated>
              <View style={styles.cardTitle}>
                <ShieldCheck size={17} color={colors.primary} strokeWidth={1.7} />
                <AppText variant="title">Access rules</AppText>
              </View>
              <View style={{ marginTop: spacing.sm, gap: 7 }}>
                {[
                  'Your email must match the invitation exactly.',
                  'The link works once and must not be expired.',
                  'Your own transactions remain yours to edit or delete.',
                ].map((line) => (
                  <View key={line} style={styles.stepRow}>
                    <Check size={12} color={colors.success} strokeWidth={2.2} />
                    <AppText variant="caption" color={colors.muted} style={{ flex: 1 }}>
                      {line}
                    </AppText>
                  </View>
                ))}
              </View>
            </Card>

            <Button
              label={acceptInvitation.isPending ? 'Accepting invitation' : 'Accept invitation'}
              onPress={() => void accept()}
              loading={acceptInvitation.isPending}
              size="lg"
              style={{ marginTop: spacing.xl, alignSelf: 'stretch' }}
              iconRight={<ArrowRight size={17} color={colors.onPrimary} strokeWidth={1.8} />}
            />
            <Button
              label="Create my own space instead"
              variant="secondary"
              onPress={() => router.replace('/join')}
              style={{ marginTop: 10, alignSelf: 'stretch' }}
            />
            <TextButton
              label="Sign out"
              onPress={() => {
                void signOut().then(() => router.replace('/(auth)/welcome'));
              }}
              color={colors.muted}
              style={{ marginTop: spacing.lg, alignSelf: 'center' }}
            />

            <View style={styles.safeRow}>
              <ShieldCheck size={13} color={colors.faint} strokeWidth={1.6} />
              <AppText variant="caption" color={colors.faint} style={{ fontSize: 10.5 }}>
                Acceptance runs inside a security-definer database function.
              </AppText>
            </View>
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xxl,
    flexGrow: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: spacing.huge,
    paddingBottom: spacing.xl,
  },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  cardTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
  },
  errorBanner: {
    borderRadius: radius.sm,
    padding: 12,
    marginTop: spacing.lg,
    alignSelf: 'stretch',
  },
  safeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    marginTop: spacing.lg,
  },
});
