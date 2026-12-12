import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ArrowLeft, ArrowRight, Mail, Ticket, UserRound } from 'lucide-react-native';
import React, { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { BrandLockup } from '@/components/brand/Brand';
import { AppText } from '@/components/ui/AppText';
import { Button, TextButton } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/contexts/AuthProvider';
import { toUserMessage } from '@/lib/errors';
import { parseInviteToken } from '@/lib/invite';
import {
  passwordStrength,
  registerSchema,
  zodFieldErrors,
  type FieldErrors,
} from '@/lib/validation';
import { radius, spacing, useTheme } from '@/theme';

export default function RegisterScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ invite?: string }>();
  const { signUp } = useAuth();
  const { colors, scheme } = useTheme();
  const emailRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const passwordRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const confirmRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const attachedInvite = params.invite ? parseInviteToken(params.invite) : null;
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [showInviteField, setShowInviteField] = useState(!attachedInvite);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(null);

  const strength = passwordStrength(password);

  const submit = async () => {
    setFormError(null);
    const parsed = registerSchema.safeParse({
      displayName,
      email,
      password,
      confirmPassword,
    });
    if (!parsed.success) {
      setErrors(zodFieldErrors(parsed.error));
      return;
    }
    let token: string | null = attachedInvite;
    if (!token && inviteCode.trim()) {
      token = parseInviteToken(inviteCode);
      if (!token) {
        setErrors((current) => ({
          ...current,
          inviteCode: 'Paste a valid invitation link or code.',
        }));
        return;
      }
    }
    setErrors({});
    setLoading(true);
    try {
      const result = await signUp(
        parsed.data.displayName,
        parsed.data.email,
        parsed.data.password,
      );
      if (result.needsConfirmation) {
        setConfirmationEmail(parsed.data.email);
        return;
      }
      if (token) router.replace(`/invite/${token}`);
      else router.replace('/');
    } catch (caught) {
      setFormError(toUserMessage(caught));
    } finally {
      setLoading(false);
    }
  };

  if (confirmationEmail) {
    return (
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
        <ScrollView contentContainerStyle={styles.confirmContent}>
          <BrandLockup size="sm" centered />
          <View style={[styles.mailIcon, { backgroundColor: colors.primarySoft }]}>
            <Mail size={26} color={colors.primary} strokeWidth={1.5} />
          </View>
          <AppText variant="h2" align="center" style={{ marginTop: spacing.lg }}>
            Check your inbox
          </AppText>
          <AppText variant="body" align="center" color={colors.muted} style={{ marginTop: 8 }}>
            We sent a confirmation link to {confirmationEmail}. Confirm your email, then
            reopen your invitation link to join the shared space.
          </AppText>
          <Button
            label="Back to sign in"
            onPress={() => router.replace('/(auth)/login')}
            style={{ marginTop: spacing.xxl, alignSelf: 'stretch' }}
          />
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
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
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Go back"
              hitSlop={10}
              onPress={() =>
                router.canGoBack() ? router.back() : router.replace('/(auth)/welcome')
              }
              style={styles.back}
            >
              <ArrowLeft size={20} color={colors.ink} strokeWidth={1.6} />
            </Pressable>
            <BrandLockup size="sm" />
          </View>

          <AppText variant="overline" color={colors.muted} style={{ marginTop: spacing.lg }}>
            Invitation-only access
          </AppText>
          <AppText variant="h1" style={{ marginTop: 6 }}>
            Create your{'\n'}account.
          </AppText>
          <AppText variant="body" color={colors.muted} style={{ marginTop: 8, maxWidth: 320 }}>
            Your transactions stay private to you, while the shared ledger stays visible to
            both of you.
          </AppText>

          {attachedInvite ? (
            <View style={[styles.invitePill, { backgroundColor: colors.primarySoft }]}>
              <Ticket size={14} color={colors.primary} strokeWidth={1.7} />
              <AppText variant="caption" color={colors.primary}>
                Invitation attached to this registration
              </AppText>
            </View>
          ) : null}

          {formError ? (
            <View
              style={[
                styles.errorBanner,
                { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
              ]}
            >
              <AppText variant="caption" color={colors.danger}>
                {formError}
              </AppText>
            </View>
          ) : null}

          <View style={styles.form}>
            <Input
              label="Full name"
              value={displayName}
              onChangeText={setDisplayName}
              placeholder="Bim or Via"
              autoCapitalize="words"
              autoComplete="name"
              textContentType="name"
              leftIcon={<UserRound size={17} color={colors.muted} strokeWidth={1.6} />}
              error={errors.displayName}
              returnKeyType="next"
              onSubmitEditing={() => emailRef.current?.focus()}
            />
            <Input
              ref={emailRef}
              label="Email address"
              value={email}
              onChangeText={setEmail}
              placeholder="you@email.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
              leftIcon={<Mail size={17} color={colors.muted} strokeWidth={1.6} />}
              error={errors.email}
              containerStyle={{ marginTop: spacing.md }}
              returnKeyType="next"
              onSubmitEditing={() => passwordRef.current?.focus()}
            />

            {!attachedInvite && showInviteField ? (
              <Input
                label="Invitation code"
                value={inviteCode}
                onChangeText={setInviteCode}
                placeholder="Paste the code from your invitation"
                autoCapitalize="none"
                autoCorrect={false}
                leftIcon={<Ticket size={17} color={colors.muted} strokeWidth={1.6} />}
                error={errors.inviteCode}
                hint="Ask your partner for the invitation link. This step keeps registration private."
                containerStyle={{ marginTop: spacing.md }}
              />
            ) : null}

            <Input
              ref={passwordRef}
              secure
              label="Password"
              value={password}
              onChangeText={setPassword}
              placeholder="At least 8 characters"
              autoCapitalize="none"
              autoComplete="new-password"
              textContentType="newPassword"
              error={errors.password}
              containerStyle={{ marginTop: spacing.md }}
              returnKeyType="next"
              onSubmitEditing={() => confirmRef.current?.focus()}
            />
            {password ? (
              <View style={styles.strengthRow}>
                {[1, 2, 3, 4].map((level) => (
                  <View
                    key={level}
                    style={[
                      styles.strengthBar,
                      {
                        backgroundColor:
                          strength.score >= level ? colors.sage : colors.surfaceMuted,
                      },
                    ]}
                  />
                ))}
                <AppText variant="caption" color={colors.muted} style={{ marginLeft: 6 }}>
                  {strength.label}
                </AppText>
              </View>
            ) : null}
            <Input
              ref={confirmRef}
              secure
              label="Confirm password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Repeat your password"
              autoCapitalize="none"
              autoComplete="new-password"
              textContentType="newPassword"
              error={errors.confirmPassword}
              containerStyle={{ marginTop: spacing.md }}
              returnKeyType="go"
              onSubmitEditing={() => void submit()}
            />

            <Button
              label="Create account"
              onPress={() => void submit()}
              loading={loading}
              size="lg"
              iconRight={<ArrowRight size={17} color={colors.onPrimary} strokeWidth={1.8} />}
              style={{ marginTop: spacing.xl }}
            />

            <View style={styles.signinRow}>
              <AppText variant="caption" color={colors.muted}>
                Already have an account?{' '}
              </AppText>
              <TextButton
                label="Sign in"
                onPress={() => router.push('/(auth)/login')}
              />
            </View>

            <Card variant="muted" style={{ marginTop: spacing.lg }}>
              <AppText variant="caption" color={colors.muted}>
                Every account belongs to one shared space. The database verifies your
                invitation before an account can be created.
              </AppText>
            </Card>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    paddingHorizontal: spacing.xl,
    paddingTop: 44,
    paddingBottom: 40,
  },
  confirmContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  back: {
    width: 38,
    height: 38,
    justifyContent: 'center',
  },
  mailIcon: {
    width: 64,
    height: 64,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xxl,
  },
  invitePill: {
    marginTop: spacing.md,
    borderRadius: radius.pill,
    paddingVertical: 8,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    alignSelf: 'flex-start',
  },
  errorBanner: {
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 12,
    marginTop: spacing.md,
  },
  form: { marginTop: spacing.lg },
  strengthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 8,
  },
  strengthBar: {
    height: 3,
    flex: 1,
    borderRadius: 2,
  },
  signinRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.lg,
    gap: 2,
  },
});
