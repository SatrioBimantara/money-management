import { useRouter } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import {
  Check,
  Clock3,
  Copy,
  Mail,
  Pencil,
  Share2,
  ShieldCheck,
  Ticket,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  View,
} from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button, IconButton } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/SegmentedControl';
import { Input } from '@/components/ui/Input';
import { ScreenHeader } from '@/components/ui/Headers';
import { Screen } from '@/components/ui/Screen';
import { EmptyState, ErrorState, LoadingView } from '@/components/ui/States';
import { useToast } from '@/components/ui/ToastProvider';
import { useAuth } from '@/contexts/AuthProvider';
import { useInvitations, useMembers } from '@/hooks/useData';
import {
  useCreateInvitation,
  useRemoveMember,
  useRenameSharedSpace,
  useRevokeInvitation,
} from '@/hooks/useMutations';
import { INVITE_EMAIL_ENABLED } from '@/lib/constants';
import { formatDateLong } from '@/lib/date';
import { toUserMessage } from '@/lib/errors';
import { buildInviteLink } from '@/lib/links';
import {
  inviteEmailSchema,
  spaceNameSchema,
  zodFieldErrors,
  type FieldErrors,
} from '@/lib/validation';
import { sendInvitationEmail } from '@/services/spaces';
import { radius, spacing, useTheme } from '@/theme';
import type { Invitation, MemberWithProfile, NewInvitation } from '@/types/database';

const EXPIRY_OPTIONS = [
  { value: 24, label: '24 hours' },
  { value: 72, label: '3 days' },
  { value: 168, label: '7 days' },
] as const;

function invitationStatus(invitation: Invitation): {
  label: string;
  color: 'success' | 'danger' | 'warning' | 'muted';
} {
  if (invitation.accepted_at) return { label: 'Accepted', color: 'success' };
  if (invitation.revoked_at) return { label: 'Revoked', color: 'danger' };
  if (new Date(invitation.expires_at).getTime() < Date.now()) {
    return { label: 'Expired', color: 'warning' };
  }
  return { label: 'Pending', color: 'muted' };
}

export default function SharedSpaceScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { membership, user, profile, refreshIdentity } = useAuth();
  const { showToast } = useToast();
  const spaceId = membership?.space.id;
  const isOwner = membership?.member.role === 'owner';

  const membersQuery = useMembers(spaceId);
  const invitationsQuery = useInvitations(spaceId, Boolean(isOwner));
  const createInvitation = useCreateInvitation(spaceId ?? '');
  const revokeInvitation = useRevokeInvitation(spaceId ?? '');
  const renameSpace = useRenameSharedSpace(spaceId ?? '');
  const removeMember = useRemoveMember(spaceId ?? '');

  const [inviteSheet, setInviteSheet] = useState(false);
  const [email, setEmail] = useState('');
  const [expiryHours, setExpiryHours] = useState<number>(72);
  const [inviteErrors, setInviteErrors] = useState<FieldErrors>({});
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [createdInvite, setCreatedInvite] = useState<
    (NewInvitation & { email: string }) | null
  >(null);
  const [sendingEmail, setSendingEmail] = useState(false);

  const [nameSheet, setNameSheet] = useState(false);
  const [spaceName, setSpaceName] = useState(membership?.space.name ?? '');
  const [nameError, setNameError] = useState<string | null>(null);
  const [nameSaving, setNameSaving] = useState(false);

  const members = membersQuery.data ?? [];
  const invitations = invitationsQuery.data ?? [];

  const pendingInvitations = useMemo(
    () => invitations.filter((invitation) => !invitation.accepted_at && !invitation.revoked_at),
    [invitations],
  );

  if (!membership || !spaceId) return <LoadingView label="Opening shared space" />;

  const openInvite = () => {
    setEmail('');
    setExpiryHours(72);
    setInviteErrors({});
    setInviteError(null);
    setInviteSheet(true);
  };

  const submitInvitation = () => {
    setInviteError(null);
    const parsed = inviteEmailSchema.safeParse({ email });
    if (!parsed.success) {
      setInviteErrors(zodFieldErrors(parsed.error));
      return;
    }
    setInviteErrors({});
    createInvitation.mutate(
      { email: parsed.data.email, expiresInHours: expiryHours },
      {
        onSuccess: async (invitation) => {
          setCreatedInvite({ ...invitation, email: parsed.data.email });
          setInviteSheet(false);
          showToast('Invitation created');
          if (INVITE_EMAIL_ENABLED) {
            setSendingEmail(true);
            try {
              await sendInvitationEmail({
                spaceId,
                email: parsed.data.email,
                inviteUrl: buildInviteLink(invitation.token),
                spaceName: membership.space.name,
              });
              showToast('Invitation emailed');
            } catch {
              showToast('Invitation ready, but the email could not be sent.', 'error');
            } finally {
              setSendingEmail(false);
            }
          }
        },
        onError: (caught) => setInviteError(toUserMessage(caught)),
      },
    );
  };

  const copyInvite = async () => {
    if (!createdInvite) return;
    await Clipboard.setStringAsync(buildInviteLink(createdInvite.token));
    showToast('Invitation link copied', 'info');
  };

  const shareInvite = async () => {
    if (!createdInvite) return;
    const link = buildInviteLink(createdInvite.token);
    try {
      await Share.share({
        title: 'Fintrack invitation',
        message: `Join my Fintrack shared space, ${membership.space.name}:\n${link}\n\nOpen this link on an Android device with Fintrack installed. It can be used only once.`,
      });
    } catch {
      showToast('The invitation could not be shared.', 'error');
    }
  };

  const confirmRevoke = (invitation: Invitation) => {
    Alert.alert(
      'Revoke this invitation?',
      `${invitation.invited_email} will no longer be able to use this link.`,
      [
        { text: 'Keep it', style: 'cancel' },
        {
          text: 'Revoke',
          style: 'destructive',
          onPress: () => {
            revokeInvitation.mutate(invitation.id, {
              onSuccess: () => showToast('Invitation revoked'),
              onError: (caught) => showToast(toUserMessage(caught), 'error'),
            });
          },
        },
      ],
    );
  };

  const confirmRemove = (member: MemberWithProfile) => {
    const name = member.profile.display_name;
    Alert.alert(
      `Remove ${name}?`,
      `${name} will immediately lose access to the shared ledger. Their existing transactions stay in the space and remain read-only for everyone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove member',
          style: 'destructive',
          onPress: () => {
            removeMember.mutate(member.user_id, {
              onSuccess: () => showToast(`${name} removed from the space`),
              onError: (caught) => showToast(toUserMessage(caught), 'error'),
            });
          },
        },
      ],
    );
  };

  const openRename = () => {
    setSpaceName(membership.space.name);
    setNameError(null);
    setNameSheet(true);
  };

  const submitRename = async () => {
    setNameError(null);
    const parsed = spaceNameSchema.safeParse({ name: spaceName });
    if (!parsed.success) {
      setNameError(zodFieldErrors(parsed.error).name ?? 'Enter a valid name.');
      return;
    }
    setNameSaving(true);
    try {
      await renameSpace.mutateAsync(parsed.data.name);
      await refreshIdentity();
      setNameSheet(false);
      showToast('Shared space renamed');
    } catch (caught) {
      setNameError(toUserMessage(caught));
    } finally {
      setNameSaving(false);
    }
  };

  const statusColors = {
    success: colors.success,
    danger: colors.danger,
    warning: colors.warning,
    muted: colors.muted,
  } as const;

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader
        title="Shared Space"
        subtitle="Members, invitations, and access"
        right={
          isOwner ? (
            <IconButton
              accessibilityLabel="Rename shared space"
              onPress={openRename}
              icon={<Pencil size={16} color={colors.ink} strokeWidth={1.7} />}
            />
          ) : null
        }
      />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View
          style={[
            styles.hero,
            { backgroundColor: colors.primary, borderColor: colors.primary },
          ]}
        >
          <View style={styles.heroTop}>
            <View style={styles.heroMark}>
              <Users size={22} color={colors.primaryDeep} strokeWidth={1.6} />
            </View>
            <View style={[styles.rolePill, { backgroundColor: 'rgba(247,244,234,0.2)' }]}>
              <AppText variant="caption" style={{ color: colors.onPrimary, fontSize: 9.5 }}>
                {isOwner ? 'Owner' : 'Member'}
              </AppText>
            </View>
          </View>
          <AppText variant="h2" color={colors.onPrimary} style={{ marginTop: spacing.md }}>
            {membership.space.name}
          </AppText>
          <AppText
            variant="caption"
            style={{ color: colors.onPrimary, opacity: 0.72, marginTop: 4 }}
          >
            {members.length} of 2 members · Created{' '}
            {formatDateLong(membership.space.created_at.slice(0, 10))}
          </AppText>
          <View style={styles.avatarRow}>
            {members.slice(0, 2).map((member, index) => (
              <View
                key={member.id}
                style={{ marginLeft: index === 0 ? 0 : -10, zIndex: 2 - index }}
              >
                <Avatar
                  name={member.profile.display_name}
                  seed={member.user_id}
                  size={34}
                  ring
                />
              </View>
            ))}
            {members.length < 2 ? (
              <View
                style={[
                  styles.emptyAvatar,
                  { borderColor: 'rgba(247,244,234,0.42)' },
                ]}
              >
                <UserPlus size={14} color={colors.onPrimary} strokeWidth={1.7} />
              </View>
            ) : null}
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <View>
            <AppText variant="h3">Members</AppText>
            <AppText variant="caption" color={colors.muted}>
              Shared visibility, individual ownership
            </AppText>
          </View>
          {members.length < 2 && isOwner ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Invite a member"
              onPress={openInvite}
              style={styles.inlineAction}
            >
              <UserPlus size={14} color={colors.primary} strokeWidth={1.7} />
              <AppText variant="label" color={colors.primary} style={{ fontSize: 12 }}>
                Invite
              </AppText>
            </Pressable>
          ) : null}
        </View>

        <Card padded={false}>
          {membersQuery.isLoading && members.length === 0 ? (
            <LoadingView label="Loading members" />
          ) : membersQuery.error ? (
            <ErrorState
              message="Members could not be loaded."
              onRetry={() => void membersQuery.refetch()}
            />
          ) : (
            members.map((member, index) => {
              const isYou = member.user_id === user?.id;
              return (
                <View key={member.id}>
                  <View style={styles.memberRow}>
                    <Avatar
                      name={member.profile.display_name}
                      seed={member.user_id}
                      size={42}
                    />
                    <View style={{ flex: 1 }}>
                      <View style={styles.memberNameRow}>
                        <AppText variant="bodyMedium">
                          {member.profile.display_name}
                          {isYou ? ' (you)' : ''}
                        </AppText>
                        <View
                          style={[
                            styles.memberRole,
                            {
                              backgroundColor:
                                member.role === 'owner'
                                  ? colors.primarySoft
                                  : colors.surfaceMuted,
                            },
                          ]}
                        >
                          <AppText
                            variant="caption"
                            color={member.role === 'owner' ? colors.primary : colors.muted}
                            style={{ fontSize: 9 }}
                          >
                            {member.role === 'owner' ? 'Owner' : 'Member'}
                          </AppText>
                        </View>
                      </View>
                      <AppText variant="caption" color={colors.muted}>
                        Joined {formatDateLong(member.joined_at.slice(0, 10))}
                      </AppText>
                    </View>
                    {isOwner && !isYou && member.role !== 'owner' ? (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Remove ${member.profile.display_name}`}
                        onPress={() => confirmRemove(member)}
                        hitSlop={8}
                        style={[styles.removeButton, { backgroundColor: colors.dangerSoft }]}
                      >
                        <Trash2 size={14} color={colors.danger} strokeWidth={1.7} />
                      </Pressable>
                    ) : null}
                  </View>
                  {index < members.length - 1 ? (
                    <View style={[styles.divider, { backgroundColor: colors.border }]} />
                  ) : null}
                </View>
              );
            })
          )}
        </Card>

        {members.length < 2 ? (
          <View
            style={[
              styles.invitePrompt,
              { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
            ]}
          >
            <View style={[styles.promptIcon, { backgroundColor: colors.surface }]}>
              <Ticket size={18} color={colors.primary} strokeWidth={1.6} />
            </View>
            <View style={{ flex: 1 }}>
              <AppText variant="bodyMedium">One seat is still open</AppText>
              <AppText variant="caption" color={colors.muted} style={{ marginTop: 2 }}>
                {isOwner
                  ? 'Invite your partner to complete the shared space. Invitations expire and work once.'
                  : 'Ask the space owner to send an invitation if your partner has not joined yet.'}
              </AppText>
            </View>
            {isOwner ? (
              <IconButton
                accessibilityLabel="Create an invitation"
                onPress={openInvite}
                icon={<UserPlus size={16} color={colors.primary} strokeWidth={1.7} />}
                variant="plain"
              />
            ) : null}
          </View>
        ) : null}

        {isOwner ? (
          <>
            <View style={styles.sectionHeader}>
              <View>
                <AppText variant="h3">Invitations</AppText>
                <AppText variant="caption" color={colors.muted}>
                  {pendingInvitations.length} pending · owner only
                </AppText>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Create invitation"
                onPress={openInvite}
                style={styles.inlineAction}
              >
                <Mail size={14} color={colors.primary} strokeWidth={1.7} />
                <AppText variant="label" color={colors.primary} style={{ fontSize: 12 }}>
                  New
                </AppText>
              </Pressable>
            </View>

            <Card padded={false}>
              {invitationsQuery.isLoading && invitations.length === 0 ? (
                <LoadingView label="Loading invitations" />
              ) : invitationsQuery.error ? (
                <ErrorState
                  message="Invitations could not be loaded."
                  onRetry={() => void invitationsQuery.refetch()}
                />
              ) : invitations.length === 0 ? (
                <EmptyState
                  icon={<Ticket size={22} color={colors.primary} strokeWidth={1.5} />}
                  title="No invitations yet"
                  message="Create a single-use invitation for your partner. It expires automatically."
                  actionLabel="Create invitation"
                  onAction={openInvite}
                />
              ) : (
                invitations.map((invitation, index) => {
                  const status = invitationStatus(invitation);
                  const canRevoke = status.label === 'Pending';
                  return (
                    <View key={invitation.id}>
                      <View style={styles.inviteRow}>
                        <View
                          style={[
                            styles.inviteIcon,
                            { backgroundColor: colors.surfaceMuted },
                          ]}
                        >
                          <Mail size={15} color={colors.primary} strokeWidth={1.6} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <AppText variant="bodyMedium" numberOfLines={1}>
                            {invitation.invited_email}
                          </AppText>
                          <View style={styles.inviteMeta}>
                            <Clock3 size={10} color={colors.muted} strokeWidth={1.7} />
                            <AppText variant="caption" color={colors.muted} style={{ fontSize: 10 }}>
                              {invitation.accepted_at
                                ? `Accepted ${formatDateLong(invitation.accepted_at.slice(0, 10))}`
                                : `Expires ${formatDateLong(invitation.expires_at.slice(0, 10))}`}
                            </AppText>
                          </View>
                        </View>
                        <View
                          style={[
                            styles.statusPill,
                            { backgroundColor: `${statusColors[status.color]}1F` },
                          ]}
                        >
                          <AppText
                            variant="caption"
                            color={statusColors[status.color]}
                            style={{ fontSize: 9 }}
                          >
                            {status.label}
                          </AppText>
                        </View>
                        {canRevoke ? (
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`Revoke invitation for ${invitation.invited_email}`}
                            hitSlop={8}
                            onPress={() => confirmRevoke(invitation)}
                          >
                            <X size={15} color={colors.muted} strokeWidth={1.8} />
                          </Pressable>
                        ) : null}
                      </View>
                      {index < invitations.length - 1 ? (
                        <View style={[styles.divider, { backgroundColor: colors.border }]} />
                      ) : null}
                    </View>
                  );
                })
              )}
            </Card>
          </>
        ) : (
          <View
            style={[
              styles.ownerNote,
              { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
            ]}
          >
            <ShieldCheck size={16} color={colors.primary} strokeWidth={1.6} />
            <AppText variant="caption" color={colors.muted} style={{ flex: 1 }}>
              Only the space owner can invite, revoke invitations, rename the space, or
              remove members. Your own transactions stay under your control.
            </AppText>
          </View>
        )}

        <View style={styles.footer}>
          <AppText variant="caption" color={colors.faint} align="center">
            Shared space ID · {membership.space.id.slice(0, 8)}…
          </AppText>
          <AppText variant="caption" color={colors.faint} align="center" style={{ fontSize: 10 }}>
            Every member and transaction query is filtered by row-level security.
          </AppText>
        </View>
      </ScrollView>

      <BottomSheet
        visible={inviteSheet}
        onClose={() => setInviteSheet(false)}
        title="Invite your partner"
        subtitle="One secure, single-use link for this email address."
        scrollable
      >
        {inviteError ? (
          <View style={[styles.error, { backgroundColor: colors.dangerSoft }]}>
            <AppText variant="caption" color={colors.danger}>
              {inviteError}
            </AppText>
          </View>
        ) : null}
        <Input
          label="Partner's email"
          value={email}
          onChangeText={setEmail}
          placeholder="partner@email.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          textContentType="emailAddress"
          error={inviteErrors.email}
          maxLength={254}
        />
        <AppText variant="label" color={colors.muted} style={styles.sheetLabel}>
          Link expires after
        </AppText>
        <View style={styles.chipRow}>
          {EXPIRY_OPTIONS.map((option) => (
            <Chip
              key={option.value}
              label={option.label}
              selected={expiryHours === option.value}
              onPress={() => setExpiryHours(option.value)}
            />
          ))}
        </View>
        <View
          style={[
            styles.note,
            { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
          ]}
        >
          <ShieldCheck size={15} color={colors.primary} strokeWidth={1.6} />
          <AppText variant="caption" color={colors.muted} style={{ flex: 1 }}>
            Only a SHA-256 hash of the token is stored. Creating a new invitation revokes
            the previous pending link for this space.
          </AppText>
        </View>
        <Button
          label={createInvitation.isPending ? 'Creating invitation' : 'Create invitation'}
          onPress={submitInvitation}
          loading={createInvitation.isPending}
          style={{ marginTop: spacing.lg }}
          icon={<Ticket size={16} color={colors.onPrimary} strokeWidth={1.7} />}
        />
      </BottomSheet>

      <BottomSheet
        visible={Boolean(createdInvite)}
        onClose={() => setCreatedInvite(null)}
        title="Invitation ready"
        subtitle={
          createdInvite
            ? `For ${createdInvite.email} · expires ${formatDateLong(createdInvite.expiresAt.slice(0, 10))}`
            : undefined
        }
        scrollable
      >
        <View style={[styles.successIcon, { backgroundColor: colors.successSoft }]}>
          <Check size={24} color={colors.success} strokeWidth={2} />
        </View>
        <AppText variant="body" color={colors.inkSoft} style={{ marginTop: spacing.md }}>
          Send this link to your partner. They must open it on a device with Fintrack
          installed, then sign in or create their account using this email address.
        </AppText>
        <View
          style={[
            styles.linkBox,
            { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
          ]}
        >
          <AppText
            selectable
            style={{ fontFamily: 'monospace', fontSize: 11, color: colors.inkSoft }}
          >
            {createdInvite ? buildInviteLink(createdInvite.token) : ''}
          </AppText>
        </View>
        <View style={styles.sheetActions}>
          <Button
            label="Copy link"
            variant="secondary"
            onPress={() => void copyInvite()}
            fullWidth={false}
            style={{ flex: 1 }}
            icon={<Copy size={15} color={colors.ink} strokeWidth={1.7} />}
          />
          <Button
            label="Share"
            onPress={() => void shareInvite()}
            fullWidth={false}
            style={{ flex: 1 }}
            icon={<Share2 size={15} color={colors.onPrimary} strokeWidth={1.7} />}
          />
        </View>
        {sendingEmail ? (
          <AppText variant="caption" color={colors.muted} align="center" style={{ marginTop: 10 }}>
            Sending the invitation email…
          </AppText>
        ) : null}
        <Button
          label="Done"
          variant="ghost"
          onPress={() => setCreatedInvite(null)}
          style={{ marginTop: spacing.sm }}
        />
      </BottomSheet>

      <BottomSheet
        visible={nameSheet}
        onClose={() => setNameSheet(false)}
        title="Rename shared space"
        subtitle="Both members will see the new name immediately."
      >
        {nameError ? (
          <View style={[styles.error, { backgroundColor: colors.dangerSoft }]}>
            <AppText variant="caption" color={colors.danger}>
              {nameError}
            </AppText>
          </View>
        ) : null}
        <Input
          label="Space name"
          value={spaceName}
          onChangeText={setSpaceName}
          placeholder="Our shared ledger"
          maxLength={60}
          autoFocus
        />
        <View style={styles.sheetActions}>
          <Button
            label="Cancel"
            variant="secondary"
            onPress={() => setNameSheet(false)}
            fullWidth={false}
            style={{ flex: 1 }}
          />
          <Button
            label="Save name"
            onPress={() => void submitRename()}
            loading={nameSaving}
            fullWidth={false}
            style={{ flex: 1.4 }}
          />
        </View>
      </BottomSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  hero: {
    borderRadius: radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.lg,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroMark: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: 'rgba(247,244,234,0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rolePill: {
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.md,
  },
  emptyAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -10,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: spacing.xl,
    marginBottom: 10,
    gap: 8,
  },
  inlineAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    padding: spacing.md,
  },
  memberNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  memberRole: {
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  removeButton: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: spacing.md,
  },
  invitePrompt: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 16,
    padding: 13,
    marginTop: spacing.md,
  },
  promptIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inviteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: spacing.md,
  },
  inviteIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inviteMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  statusPill: {
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  ownerNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 14,
    padding: 12,
    marginTop: spacing.xl,
  },
  footer: {
    marginTop: spacing.xl,
    gap: 3,
  },
  error: {
    borderRadius: 10,
    padding: 11,
    marginBottom: spacing.sm,
  },
  sheetLabel: {
    marginTop: spacing.lg,
    marginBottom: 8,
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    padding: 11,
    marginTop: spacing.md,
  },
  successIcon: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  linkBox: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    padding: 12,
    marginTop: spacing.md,
  },
  sheetActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: spacing.lg,
  },
});
