import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  ArrowRight,
  Home,
  LogOut,
  ShieldCheck,
  Sparkles,
  Ticket,
} from 'lucide-react-native';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { BrandLockup } from '@/components/brand/Brand';
import { MountainWaves } from '@/components/brand/MountainWaves';
import { AppText } from '@/components/ui/AppText';
import { BootScreen } from '@/components/ui/BootScreen';
import { Button, TextButton } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Screen } from '@/components/ui/Screen';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useToast } from '@/components/ui/ToastProvider';
import { useAuth } from '@/contexts/AuthProvider';
import { useAcceptInvitation, useCreateSharedSpace } from '@/hooks/useMutations';
import { toUserMessage } from '@/lib/errors';
import { parseInviteToken } from '@/lib/invite';
import {
  spaceNameSchema,
  zodFieldErrors,
  type FieldErrors,
} from '@/lib/validation';
import { radius, spacing, useTheme } from '@/theme';

type JoinMode = 'create' | 'join';

export default function JoinScreen() {
  const router = useRouter();
  const { colors, scheme } = useTheme();
  const { showToast } = useToast();
  const { status, user, signOut, refreshIdentity } = useAuth();
  const params = useLocalSearchParams<{ invite?: string }>();
  const attachedToken = params.invite ? parseInviteToken(params.invite) : null;

  const createSpace = useCreateSharedSpace();
  const acceptInvitation = useAcceptInvitation();

  const [mode, setMode] = useState<JoinMode>(attachedToken ? 'join' : 'create');
  const [spaceName, setSpaceName] = useState('');
  const [inviteCode, setInviteCode] = useState(attachedToken ?? '');
  const [nameErrors, setNameErrors] = useState<FieldErrors>({});
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  if (status === 'unconfigured') return <Redirect href="/setup" />;
  if (status === 'loading') return <BootScreen />;
  if (status === 'signedOut') {
    if (attachedToken) {
      return (
        <Redirect
          href={{ pathname: '/invite/[token]', params: { token: attachedToken } }}
        />
      );
    }
    return <Redirect href="/(auth)/welcome" />;
  }
  if (status === 'ready') return <Redirect href="/(app)/(tabs)" />;

  if (status === 'error') {
    return (
      <Screen>
        <View style={styles.errorWrap}>
          <BrandLockup size="sm" centered />
          <AppText variant="h2" align="center" style={{ marginTop: spacing.xl }}>
            We could not check your membership.
          </AppText>
          <AppText variant="body" align="center" color={colors.muted} style={{ marginTop: 8 }}>
            Your account is signed in, but the shared space could not be loaded. Try again,
            or sign out and return later.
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
      </Screen>
    );
  }

  const submitCreate = async () => {
    setFormError(null);
    const parsed = spaceNameSchema.safeParse({ name: spaceName });
    if (!parsed.success) {
      setNameErrors(zodFieldErrors(parsed.error));
      return;
    }
    setNameErrors({});
    try {
      const space = await createSpace.mutateAsync(parsed.data.name);
      await refreshIdentity();
      showToast(`${space.name} is ready`);
      router.replace('/(app)/(tabs)');
    } catch (caught) {
      setFormError(toUserMessage(caught));
    }
  };

  const submitJoin = async () => {
    setFormError(null);
    const token = parseInviteToken(inviteCode);
    if (!token) {
      setInviteError('Paste the full invitation link or the 64-character invitation code.');
      return;
    }
    setInviteError(null);
    try {
      await acceptInvitation.mutateAsync(token);
      await refreshIdentity();
      showToast('You joined the shared space');
      router.replace('/(app)/(tabs)');
    } catch (caught) {
      setFormError(toUserMessage(caught));
    }
  };

  const busy = createSpace.isPending || acceptInvitation.isPending;

  return (
    <Screen backgroundColor={colors.background}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <MountainWaves scheme={scheme} style={{ opacity: 0.6 }} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.topRow}>
            <BrandLockup size="sm" />
            <PressableSignOut
              onPress={() => {
                void signOut().then(() => router.replace('/(auth)/welcome'));
              }}
            />
          </View>

          <View style={styles.hero}>
            <View style={[styles.heroIcon, { backgroundColor: colors.primarySoft }]}>
              <Home size={25} color={colors.primary} strokeWidth={1.5} />
            </View>
            <AppText variant="h1" style={{ marginTop: spacing.md }}>
              Set up your{' \n'}shared space.
            </AppText>
            <AppText variant="body" color={colors.muted} style={{ marginTop: 8 }}>
              {user?.email
                ? `Signed in as ${user.email}. `
                : ''}
              Create the space first, or join one using the invitation link your partner
              sent you.
            </AppText>
          </View>

          <SegmentedControl
            options={[
              { value: 'create', label: 'Create a space' },
              { value: 'join', label: 'Join with invitation' },
            ]}
            value={mode}
            onChange={(next) => {
              setMode(next);
              setFormError(null);
            }}
            style={{ marginTop: spacing.lg }}
          />

          {formError ? (
            <View style={[styles.errorBanner, { backgroundColor: colors.dangerSoft }]}>
              <AppText variant="caption" color={colors.danger}>
                {formError}
              </AppText>
            </View>
          ) : null}

          {mode === 'create' ? (
            <Card style={{ marginTop: spacing.md }} elevated>
              <View style={styles.cardTitle}>
                <Sparkles size={17} color={colors.primary} strokeWidth={1.7} />
                <AppText variant="h3" style={{ fontSize: 18 }}>
                  Your first shared space
                </AppText>
              </View>
              <AppText variant="caption" color={colors.muted} style={{ marginTop: 4 }}>
                You become the owner. Default income and expense categories are created
                automatically. Invite your partner once the space exists.
              </AppText>
              <Input
                label="Space name"
                value={spaceName}
                onChangeText={setSpaceName}
                placeholder="Bim & Via"
                autoCapitalize="words"
                error={nameErrors.name}
                maxLength={60}
                containerStyle={{ marginTop: spacing.md }}
                returnKeyType="go"
                onSubmitEditing={() => void submitCreate()}
              />
              <Button
                label={createSpace.isPending ? 'Creating space' : 'Create shared space'}
                onPress={() => void submitCreate()}
                loading={createSpace.isPending}
                disabled={busy}
                size="lg"
                style={{ marginTop: spacing.lg }}
                iconRight={<ArrowRight size={17} color={colors.onPrimary} strokeWidth={1.8} />}
              />
              <View style={styles.safeRow}>
                <ShieldCheck size={13} color={colors.faint} strokeWidth={1.6} />
                <AppText variant="caption" color={colors.faint} style={{ fontSize: 10.5 }}>
                  Only a database function can create a space and its owner membership.
                </AppText>
              </View>
            </Card>
          ) : (
            <Card style={{ marginTop: spacing.md }} elevated>
              <View style={styles.cardTitle}>
                <Ticket size={17} color={colors.primary} strokeWidth={1.7} />
                <AppText variant="h3" style={{ fontSize: 18 }}>
                  Join your partner
                </AppText>
              </View>
              <AppText variant="caption" color={colors.muted} style={{ marginTop: 4 }}>
                Your email must match the address the invitation was created for. The link
                expires and can be used only once.
              </AppText>
              {attachedToken ? (
                <View style={[styles.attached, { backgroundColor: colors.primarySoft }]}>
                  <ShieldCheck size={14} color={colors.primary} strokeWidth={1.7} />
                  <AppText variant="caption" color={colors.primary} style={{ flex: 1 }}>
                    Invitation detected in this link.
                  </AppText>
                </View>
              ) : null}
              <Input
                label="Invitation link or code"
                value={inviteCode}
                onChangeText={(value) => {
                  setInviteCode(value);
                  setInviteError(null);
                }}
                placeholder="fintrack://invite/… or 64-character code"
                autoCapitalize="none"
                autoCorrect={false}
                error={inviteError ?? undefined}
                containerStyle={{ marginTop: spacing.md }}
              />
              <Button
                label={
                  acceptInvitation.isPending
                    ? 'Accepting invitation'
                    : 'Accept invitation'
                }
                onPress={() => void submitJoin()}
                loading={acceptInvitation.isPending}
                disabled={busy}
                size="lg"
                style={{ marginTop: spacing.lg }}
                iconRight={<ArrowRight size={17} color={colors.onPrimary} strokeWidth={1.8} />}
              />
              <View style={styles.safeRow}>
                <ShieldCheck size={13} color={colors.faint} strokeWidth={1.6} />
                <AppText variant="caption" color={colors.faint} style={{ fontSize: 10.5 }}>
                  Acceptance is validated server-side against your signed-in email.
                </AppText>
              </View>
            </Card>
          )}

          <View style={styles.footer}>
            <AppText variant="caption" color={colors.muted} align="center">
              Each account belongs to one shared space with a maximum of two members.
            </AppText>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

function PressableSignOut({ onPress }: { onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <TextButton
      label="Sign out"
      onPress={onPress}
      color={colors.muted}
      style={styles.signOut}
    />
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xxl,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  signOut: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  hero: {
    marginTop: spacing.xxl,
    marginBottom: spacing.lg,
  },
  heroIcon: {
    width: 58,
    height: 58,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBanner: {
    borderRadius: radius.sm,
    padding: 12,
    marginTop: spacing.md,
  },
  cardTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  attached: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    borderRadius: 10,
    padding: 10,
    marginTop: spacing.md,
  },
  safeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    marginTop: spacing.md,
  },
  footer: {
    marginTop: spacing.xl,
    gap: 4,
  },
  errorWrap: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
});
