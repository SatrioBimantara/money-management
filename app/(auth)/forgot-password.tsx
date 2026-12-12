import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ArrowLeft, MailCheck } from 'lucide-react-native';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { BrandLockup } from '@/components/brand/Brand';
import { AppText } from '@/components/ui/AppText';
import { Button, TextButton } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { requestPasswordReset } from '@/services/auth';
import { toUserMessage } from '@/lib/errors';
import { forgotPasswordSchema, zodFieldErrors } from '@/lib/validation';
import { radius, spacing, useTheme } from '@/theme';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const { colors, scheme } = useTheme();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async () => {
    setFormError(null);
    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      setError(zodFieldErrors(parsed.error).email);
      return;
    }
    setError(undefined);
    setLoading(true);
    try {
      await requestPasswordReset(parsed.data.email);
      setSent(true);
    } catch (caught) {
      setFormError(toUserMessage(caught));
    } finally {
      setLoading(false);
    }
  };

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
        >
          <View style={styles.topRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Go back"
              onPress={() => router.back()}
              hitSlop={10}
              style={styles.back}
            >
              <ArrowLeft size={20} color={colors.ink} strokeWidth={1.6} />
            </Pressable>
            <BrandLockup size="sm" />
          </View>

          {sent ? (
            <View style={styles.success}>
              <View style={[styles.icon, { backgroundColor: colors.primarySoft }]}>
                <MailCheck size={28} color={colors.primary} strokeWidth={1.5} />
              </View>
              <AppText variant="h2" align="center" style={{ marginTop: spacing.lg }}>
                Reset link sent
              </AppText>
              <AppText
                variant="body"
                align="center"
                color={colors.muted}
                style={{ marginTop: 8 }}
              >
                If an account exists for {email}, a password reset link is on its way. Open
                it on this device to choose a new password.
              </AppText>
              <Button
                label="Back to sign in"
                onPress={() => router.replace('/(auth)/login')}
                style={{ marginTop: spacing.xxl, alignSelf: 'stretch' }}
              />
            </View>
          ) : (
            <>
              <AppText variant="h1" style={{ marginTop: spacing.huge }}>
                Forgot your{'\n'}password?
              </AppText>
              <AppText
                variant="body"
                color={colors.muted}
                style={{ marginTop: 10, maxWidth: 320 }}
              >
                Enter the email address linked to your account. We&apos;ll send a secure
                link to reset it.
              </AppText>

              {formError ? (
                <View
                  style={[
                    styles.errorBanner,
                    { backgroundColor: colors.dangerSoft },
                  ]}
                >
                  <AppText variant="caption" color={colors.danger}>
                    {formError}
                  </AppText>
                </View>
              ) : null}

              <Input
                label="Email address"
                value={email}
                onChangeText={setEmail}
                placeholder="you@email.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                textContentType="emailAddress"
                error={error}
                containerStyle={{ marginTop: spacing.xl }}
                returnKeyType="send"
                onSubmitEditing={() => void submit()}
              />
              <Button
                label="Send reset link"
                onPress={() => void submit()}
                loading={loading}
                size="lg"
                style={{ marginTop: spacing.xl }}
              />
              <View style={styles.footer}>
                <TextButton
                  label="Return to sign in"
                  onPress={() => router.replace('/(auth)/login')}
                />
              </View>
            </>
          )}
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
    flexGrow: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  back: { width: 38, height: 38, justifyContent: 'center' },
  errorBanner: {
    borderRadius: radius.sm,
    padding: 12,
    marginTop: spacing.lg,
  },
  footer: { alignItems: 'center', marginTop: spacing.xl },
  success: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxl,
  },
  icon: {
    width: 66,
    height: 66,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
