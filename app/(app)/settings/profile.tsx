import { useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { Check, Mail, ShieldCheck } from 'lucide-react-native';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ScreenHeader } from '@/components/ui/Headers';
import { ScreenScroll } from '@/components/ui/Screen';
import { useToast } from '@/components/ui/ToastProvider';
import { useAuth } from '@/contexts/AuthProvider';
import { queryKeys } from '@/hooks/useData';
import { formatDateLong } from '@/lib/date';
import { toUserMessage } from '@/lib/errors';
import { profileSchema, zodFieldErrors, type FieldErrors } from '@/lib/validation';
import { radius, spacing, useTheme } from '@/theme';

export default function ProfileScreen() {
  const { colors } = useTheme();
  const { profile, user, membership, updateDisplayName } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [name, setName] = useState(profile?.display_name ?? '');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const displayName = profile?.display_name ?? name;
  const changed = name.trim() !== (profile?.display_name ?? '');

  const save = async () => {
    setFormError(null);
    const parsed = profileSchema.safeParse({ displayName: name });
    if (!parsed.success) {
      setErrors(zodFieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      await updateDisplayName(parsed.data.displayName);
      if (membership) {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.members(membership.space.id),
        });
      }
      showToast('Profile updated');
    } catch (caught) {
      setFormError(toUserMessage(caught));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenScroll contentContainerStyle={{ paddingHorizontal: spacing.lg }}>
      <ScreenHeader title="My Profile" subtitle="Your identity in the shared space" />

      <LinearGradient
        colors={['#31513F', '#1E3629']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <Avatar name={displayName || 'You'} seed={user?.id} size={74} ring />
        <AppText variant="h2" color="#F8F5EC" style={{ marginTop: spacing.md }}>
          {displayName || 'You'}
        </AppText>
        <View style={styles.emailRow}>
          <Mail size={12} color="rgba(247,244,234,0.7)" strokeWidth={1.6} />
          <AppText variant="caption" style={{ color: 'rgba(247,244,234,0.72)' }}>
            {user?.email}
          </AppText>
        </View>
        <View style={styles.activePill}>
          <Check size={11} color="#20382C" strokeWidth={2.4} />
          <AppText variant="caption" style={{ color: '#20382C', fontSize: 9.5 }}>
            Active User
          </AppText>
        </View>
        <View style={styles.heroFooter}>
          <View>
            <AppText variant="overline" style={{ color: 'rgba(247,244,234,0.5)', fontSize: 8.5 }}>
              Role
            </AppText>
            <AppText variant="caption" style={{ color: '#F0EDE2', fontSize: 10.5 }}>
              {membership?.member.role === 'owner' ? 'Space owner' : 'Shared member'}
            </AppText>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <AppText variant="overline" style={{ color: 'rgba(247,244,234,0.5)', fontSize: 8.5 }}>
              Member since
            </AppText>
            <AppText variant="caption" style={{ color: '#F0EDE2', fontSize: 10.5 }}>
              {membership ? formatDateLong(membership.member.joined_at.slice(0, 10)) : '—'}
            </AppText>
          </View>
        </View>
      </LinearGradient>

      <AppText variant="overline" color={colors.muted} style={styles.label}>
        Display name
      </AppText>
      <Input
        value={name}
        onChangeText={setName}
        placeholder="Your name"
        autoCapitalize="words"
        error={errors.displayName}
        maxLength={60}
      />
      {formError ? (
        <View style={[styles.error, { backgroundColor: colors.dangerSoft }]}>
          <AppText variant="caption" color={colors.danger}>
            {formError}
          </AppText>
        </View>
      ) : null}

      <Button
        label="Save changes"
        onPress={() => void save()}
        loading={saving}
        disabled={!changed}
        style={{ marginTop: spacing.lg }}
      />

      <View
        style={[
          styles.note,
          { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
        ]}
      >
        <ShieldCheck size={16} color={colors.primary} strokeWidth={1.6} />
        <AppText variant="caption" color={colors.muted} style={{ flex: 1 }}>
          Your name is visible to members of {membership?.space.name ?? 'your shared space'}.
          Transactions remain owned by your account only.
        </AppText>
      </View>
    </ScreenScroll>
  );
}

const styles = StyleSheet.create({
  hero: {
    borderRadius: radius.xl,
    padding: spacing.lg,
    alignItems: 'center',
    overflow: 'hidden',
  },
  emailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 3,
  },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#C9DBBF',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginTop: 10,
  },
  heroFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(247,244,234,0.16)',
  },
  label: {
    marginTop: spacing.xl,
    marginBottom: 8,
    fontSize: 10,
  },
  error: {
    borderRadius: 10,
    padding: 11,
    marginTop: 10,
  },
  note: {
    flexDirection: 'row',
    gap: 9,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 14,
    padding: 12,
    marginTop: spacing.lg,
  },
});
