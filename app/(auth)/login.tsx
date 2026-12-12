import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ArrowLeft, ArrowRight, Lock, Mail, ShieldCheck } from 'lucide-react-native';
import React, { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { BrandLockup } from '@/components/brand/Brand';
import { MountainWaves } from '@/components/brand/MountainWaves';
import { AppText } from '@/components/ui/AppText';
import { Button, TextButton } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/contexts/AuthProvider';
import { toUserMessage } from '@/lib/errors';
import { loginSchema, zodFieldErrors, type FieldErrors } from '@/lib/validation';
import { radius, spacing } from '@/theme';

const DARK = {
  background: '#101410',
  ink: '#F5F1E6',
  muted: '#A6AB9C',
  primary: '#A9B9A0',
  surface: '#1A1F17',
  border: '#333A2F',
  danger: '#F0A09B',
  dangerSoft: '#35211F',
};

export default function LoginScreen() {
  const router = useRouter();
  const { invite } = useLocalSearchParams<{ invite?: string }>();
  const { signIn } = useAuth();
  const passwordRef = useRef(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setFormError(null);
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setErrors(zodFieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setLoading(true);
    try {
      await signIn(parsed.data.email, parsed.data.password);
      if (invite) router.replace(`/invite/${invite}`);
      else router.replace('/');
    } catch (caught) {
      setFormError(toUserMessage(caught));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: DARK.background }]}>
      <StatusBar style="light" />
      <MountainWaves scheme="dark" style={{ opacity: 0.85 }} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/(auth)/welcome'))}
            style={styles.back}
            hitSlop={10}
          >
            <ArrowLeft size={20} color={DARK.ink} strokeWidth={1.6} />
          </Pressable>

          <View style={styles.brandRow}>
            <BrandLockup size="sm" color={DARK.ink} subtitleColor={DARK.muted} />
          </View>

          <View style={styles.hero}>
            <AppText variant="h1" color={DARK.ink} style={{ fontSize: 34 }}>
              Welcome Back
            </AppText>
            <AppText
              variant="body"
              color={DARK.muted}
              style={{ marginTop: 8, maxWidth: 290 }}
            >
              Let&apos;s continue tracking your finances together.
            </AppText>
          </View>

          {formError ? (
            <View style={[styles.errorBanner, { backgroundColor: DARK.dangerSoft }]}>
              <AppText variant="caption" color={DARK.danger}>
                {formError}
              </AppText>
            </View>
          ) : null}

          <View style={styles.form}>
            <Input
              inverted
              label="Email Address"
              value={email}
              onChangeText={setEmail}
              placeholder="you@email.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
              leftIcon={<Mail size={17} color={DARK.primary} strokeWidth={1.6} />}
              error={errors.email}
              returnKeyType="next"
              onSubmitEditing={() => {
                if (passwordRef.current) {
                  (passwordRef.current as { focus: () => void }).focus();
                }
              }}
            />
            <Input
              ref={passwordRef}
              inverted
              secure
              label="Password"
              value={password}
              onChangeText={setPassword}
              placeholder="Your password"
              autoCapitalize="none"
              autoComplete="current-password"
              textContentType="password"
              leftIcon={<Lock size={17} color={DARK.primary} strokeWidth={1.6} />}
              error={errors.password}
              returnKeyType="go"
              onSubmitEditing={() => void submit()}
              containerStyle={{ marginTop: spacing.md }}
            />
            <View style={styles.forgotRow}>
              <TextButton
                label="Forgot password?"
                onPress={() => router.push('/(auth)/forgot-password')}
                color={DARK.muted}
              />
            </View>
            <Button
              label="Login"
              onPress={() => void submit()}
              loading={loading}
              variant="inverted"
              size="lg"
              iconRight={
                <ArrowRight size={17} color="#20382C" strokeWidth={1.8} />
              }
              style={{ marginTop: spacing.xs }}
            />
          </View>

          <View style={styles.spacer} />

          <View style={styles.footer}>
            <View style={styles.signupRow}>
              <AppText variant="caption" color={DARK.muted}>
                Don&apos;t have an account?{' '}
              </AppText>
              <TextButton
                label="Register"
                onPress={() => router.push('/(auth)/register')}
                color={DARK.ink}
              />
            </View>
            <View style={styles.secureRow}>
              <ShieldCheck size={13} color={DARK.primary} strokeWidth={1.6} />
              <AppText variant="caption" color={DARK.muted} style={{ fontSize: 10.5 }}>
                Bank-grade encryption. Your data stays in your shared space.
              </AppText>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    flexGrow: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: 52,
    paddingBottom: 32,
  },
  back: {
    width: 38,
    height: 38,
    justifyContent: 'center',
  },
  brandRow: {
    marginTop: spacing.md,
    marginBottom: spacing.huge,
  },
  hero: { marginBottom: spacing.xl },
  form: { marginTop: 4 },
  errorBanner: {
    borderRadius: radius.sm,
    padding: 12,
    marginBottom: spacing.md,
  },
  forgotRow: {
    alignItems: 'flex-end',
    marginTop: 10,
    marginBottom: 6,
  },
  spacer: { flex: 1, minHeight: 28 },
  footer: { gap: 16 },
  signupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  secureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    justifyContent: 'center',
  },
});
