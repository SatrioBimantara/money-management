import { useRouter } from 'expo-router';
import {
  KeyRound,
  LockKeyhole,
  LogOut,
  Mail,
  ShieldCheck,
  Smartphone,
} from 'lucide-react-native';
import React, { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ScreenHeader } from '@/components/ui/Headers';
import { Input } from '@/components/ui/Input';
import { Divider, ScreenScroll } from '@/components/ui/Screen';
import { useToast } from '@/components/ui/ToastProvider';
import { useAuth } from '@/contexts/AuthProvider';
import { formatDateLong } from '@/lib/date';
import { toUserMessage } from '@/lib/errors';
import { updatePassword, signOutEverywhere } from '@/services/auth';
import {
  changePasswordSchema,
  passwordStrength,
  zodFieldErrors,
  type FieldErrors,
} from '@/lib/validation';
import { radius, spacing, useTheme } from '@/theme';

export default function SecurityScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { user, refreshIdentity } = useAuth();
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const strength = passwordStrength(password);
  const lastSignIn = user?.last_sign_in_at
    ? formatDateLong(user.last_sign_in_at.slice(0, 10))
    : null;

  const submit = async () => {
    setFormError(null);
    const parsed = changePasswordSchema.safeParse({ password, confirmPassword });
    if (!parsed.success) {
      setErrors(zodFieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      await updatePassword(parsed.data.password);
      await refreshIdentity();
      setPassword('');
      setConfirmPassword('');
      setOpen(false);
      showToast('Password updated');
    } catch (caught) {
      setFormError(toUserMessage(caught));
    } finally {
      setSaving(false);
    }
  };

  const confirmSignOutEverywhere = () => {
    Alert.alert(
      'Sign out on all devices?',
      'Every active session will be revoked, including this one. You will need your password to sign in again.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign out everywhere',
          style: 'destructive',
          onPress: () => {
            void signOutEverywhere()
              .then(() => router.replace('/(auth)/welcome'))
              .catch((caught) => showToast(toUserMessage(caught), 'error'));
          },
        },
      ],
    );
  };

  return (
    <ScreenScroll contentContainerStyle={{ paddingHorizontal: spacing.lg }}>
      <ScreenHeader title="Security" subtitle="Password and active sessions" />

      <View
        style={[
          styles.hero,
          { backgroundColor: colors.primary, borderColor: colors.primary },
        ]}
      >
        <View style={styles.heroIcon}>
          <ShieldCheck size={26} color={colors.primaryDeep} strokeWidth={1.6} />
        </View>
        <AppText variant="h2" color={colors.onPrimary} style={{ marginTop: spacing.md }}>
          Your account is protected.
        </AppText>
        <AppText
          variant="caption"
          style={{ color: colors.onPrimary, opacity: 0.75, marginTop: 6 }}
        >
          Supabase Auth issues short-lived access tokens and refreshes them automatically.
          Financial rows remain protected by database-level row security.
        </AppText>
      </View>

      <AppText variant="overline" color={colors.muted} style={styles.section}>
        Sign-in details
      </AppText>
      <Card padded={false}>
        <View style={styles.infoRow}>
          <View style={[styles.infoIcon, { backgroundColor: colors.surfaceMuted }]}>
            <Mail size={16} color={colors.primary} strokeWidth={1.6} />
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="caption" color={colors.muted}>
              Email address
            </AppText>
            <AppText variant="bodyMedium">{user?.email ?? 'Not available'}</AppText>
          </View>
        </View>
        <Divider inset={62} />
        <View style={styles.infoRow}>
          <View style={[styles.infoIcon, { backgroundColor: colors.surfaceMuted }]}>
            <Smartphone size={16} color={colors.primary} strokeWidth={1.6} />
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="caption" color={colors.muted}>
              Sign-in method
            </AppText>
            <AppText variant="bodyMedium">Email and password</AppText>
          </View>
        </View>
        <Divider inset={62} />
        <View style={styles.infoRow}>
          <View style={[styles.infoIcon, { backgroundColor: colors.surfaceMuted }]}>
            <LockKeyhole size={16} color={colors.primary} strokeWidth={1.6} />
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="caption" color={colors.muted}>
              Last sign-in
            </AppText>
            <AppText variant="bodyMedium">{lastSignIn ?? 'This session'}</AppText>
          </View>
        </View>
      </Card>

      <AppText variant="overline" color={colors.muted} style={styles.section}>
        Password
      </AppText>
      <Card>
        <View style={styles.passwordHeader}>
          <View style={[styles.infoIcon, { backgroundColor: colors.primarySoft }]}>
            <KeyRound size={17} color={colors.primary} strokeWidth={1.6} />
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="bodyMedium">Change password</AppText>
            <AppText variant="caption" color={colors.muted}>
              Choose at least 8 characters. Your data is not affected.
            </AppText>
          </View>
        </View>

        {open ? (
          <View style={{ marginTop: spacing.md }}>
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
              placeholder="Repeat your new password"
              autoCapitalize="none"
              autoComplete="new-password"
              textContentType="newPassword"
              error={errors.confirmPassword}
              containerStyle={{ marginTop: spacing.md }}
            />
            <View style={styles.formActions}>
              <Button
                label="Cancel"
                variant="secondary"
                onPress={() => {
                  setOpen(false);
                  setPassword('');
                  setConfirmPassword('');
                  setErrors({});
                  setFormError(null);
                }}
                fullWidth={false}
                style={{ flex: 1 }}
              />
              <Button
                label="Update password"
                onPress={() => void submit()}
                loading={saving}
                fullWidth={false}
                style={{ flex: 1.4 }}
              />
            </View>
          </View>
        ) : (
          <Button
            label="Change password"
            variant="secondary"
            onPress={() => setOpen(true)}
            style={{ marginTop: spacing.md }}
            icon={<KeyRound size={16} color={colors.ink} strokeWidth={1.7} />}
          />
        )}
      </Card>

      <AppText variant="overline" color={colors.muted} style={styles.section}>
        Sessions
      </AppText>
      <Card>
        <AppText variant="body" color={colors.inkSoft}>
          If you signed in on another device and no longer have access to it, revoke every
          session. All devices, including this one, will be signed out immediately.
        </AppText>
        <Button
          label="Sign out on all devices"
          variant="danger"
          onPress={confirmSignOutEverywhere}
          style={{ marginTop: spacing.md }}
          icon={<LogOut size={16} color="#FFF7F5" strokeWidth={1.7} />}
        />
      </Card>

      <View style={styles.footer}>
        <ShieldCheck size={14} color={colors.faint} strokeWidth={1.6} />
        <AppText variant="caption" color={colors.faint} style={{ flex: 1 }}>
          Fintrack never stores your password. Authentication is handled by Supabase Auth,
          and the mobile app only holds the public anon key.
        </AppText>
      </View>
    </ScreenScroll>
  );
}

const styles = StyleSheet.create({
  hero: {
    borderRadius: radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.lg,
  },
  heroIcon: {
    width: 52,
    height: 52,
    borderRadius: 17,
    backgroundColor: 'rgba(247,244,234,0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: {
    marginTop: spacing.xl,
    marginBottom: 8,
    marginLeft: 2,
    fontSize: 9.5,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: spacing.md,
  },
  infoIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  passwordHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  error: {
    borderRadius: 10,
    padding: 11,
    marginBottom: spacing.sm,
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
  formActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: spacing.lg,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    marginTop: spacing.lg,
    paddingHorizontal: 2,
  },
});
