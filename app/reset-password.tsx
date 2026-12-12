import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { KeyRound } from 'lucide-react-native';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { BrandLockup } from '@/components/brand/Brand';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/contexts/AuthProvider';
import { useToast } from '@/components/ui/ToastProvider';
import { toUserMessage } from '@/lib/errors';
import { updatePassword } from '@/services/auth';
import {
  changePasswordSchema,
  passwordStrength,
  zodFieldErrors,
  type FieldErrors,
} from '@/lib/validation';
import { spacing, useTheme } from '@/theme';

export default function ResetPasswordScreen() {
  const router = useRouter();
  const { colors, scheme } = useTheme();
  const { session, refreshIdentity } = useAuth();
  const { showToast } = useToast();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setFormError(null);
    const parsed = changePasswordSchema.safeParse({ password, confirmPassword });
    if (!parsed.success) {
      setErrors(zodFieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setLoading(true);
    try {
      await updatePassword(parsed.data.password);
      await refreshIdentity();
      showToast('Password updated. You are signed in.');
      router.replace('/');
    } catch (caught) {
      setFormError(toUserMessage(caught));
    } finally {
      setLoading(false);
    }
  };

  const strength = passwordStrength(password);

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
          <BrandLockup size="sm" />
          <View style={[styles.icon, { backgroundColor: colors.primarySoft }]}>
            <KeyRound size={25} color={colors.primary} strokeWidth={1.5} />
          </View>
          <AppText variant="h1" style={{ marginTop: spacing.lg }}>
            Set a new{'\n'}password.
          </AppText>
          <AppText variant="body" color={colors.muted} style={{ marginTop: 10 }}>
            Choose a password you have not used before. It protects both your personal
            transactions and the shared ledger.
          </AppText>

          {!session ? (
            <View style={{ marginTop: spacing.xl }}>
              <AppText variant="body" color={colors.danger}>
                This reset link has expired or was opened on a different device. Request a
                new link from the sign-in screen.
              </AppText>
              <Button
                label="Request a new link"
                onPress={() => router.replace('/(auth)/forgot-password')}
                style={{ marginTop: spacing.lg }}
              />
            </View>
          ) : (
            <>
              {formError ? (
                <View style={[styles.error, { backgroundColor: colors.dangerSoft }]}>
                  <AppText variant="caption" color={colors.danger}>
                    {formError}
                  </AppText>
                </View>
              ) : null}
              <Input
                secure
                label="New password"
                value={password}
                onChangeText={setPassword}
                placeholder="At least 8 characters"
                autoCapitalize="none"
                autoComplete="new-password"
                textContentType="newPassword"
                error={errors.password}
                containerStyle={{ marginTop: spacing.xl }}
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
                secure
                label="Confirm new password"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder="Repeat your password"
                autoCapitalize="none"
                autoComplete="new-password"
                textContentType="newPassword"
                error={errors.confirmPassword}
                containerStyle={{ marginTop: spacing.md }}
              />
              <Button
                label="Update password"
                onPress={() => void submit()}
                loading={loading}
                size="lg"
                style={{ marginTop: spacing.xl }}
              />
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
    paddingTop: 56,
    paddingBottom: 40,
  },
  icon: {
    width: 58,
    height: 58,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xxl,
  },
  error: {
    borderRadius: 10,
    padding: 12,
    marginTop: spacing.lg,
  },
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
});
