import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  Copy,
  Lock,
  Pencil,
  ReceiptText,
  Trash2,
} from 'lucide-react-native';
import * as Clipboard from 'expo-clipboard';
import React from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { Button, IconButton, TextButton } from '@/components/ui/Button';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { ScreenHeader } from '@/components/ui/Headers';
import { Divider, Screen } from '@/components/ui/Screen';
import { useToast } from '@/components/ui/ToastProvider';
import { ErrorState, LoadingView } from '@/components/ui/States';
import { useAuth } from '@/contexts/AuthProvider';
import { useTransaction } from '@/hooks/useData';
import { useDeleteTransaction } from '@/hooks/useMutations';
import { formatDateLong } from '@/lib/date';
import { toUserMessage } from '@/lib/errors';
import { formatSignedAmount } from '@/lib/format';
import { radius, spacing, useTheme } from '@/theme';

export default function TransactionDetailScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const { showToast } = useToast();
  const query = useTransaction(id);
  const remove = useDeleteTransaction(user?.id ?? '');
  const transaction = query.data;

  const isOwner = Boolean(transaction && transaction.userId === user?.id);

  const confirmDelete = () => {
    if (!transaction) return;
    Alert.alert(
      'Delete this transaction?',
      `"${transaction.description}" will be removed from the shared ledger. This cannot be undone.`,
      [
        { text: 'Keep it', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            remove.mutate(transaction.id, {
              onSuccess: () => {
                showToast('Transaction deleted');
                if (router.canGoBack()) router.back();
                else router.replace('/(app)/(tabs)/transactions');
              },
              onError: (caught) => {
                showToast(toUserMessage(caught), 'error');
              },
            });
          },
        },
      ],
    );
  };

  const copyId = async () => {
    if (!transaction) return;
    await Clipboard.setStringAsync(transaction.id);
    showToast('Transaction ID copied', 'info');
  };

  if (query.isLoading) {
    return (
      <Screen edges={['top', 'bottom']}>
        <ScreenHeader title="Transaction" />
        <LoadingView label="Opening transaction" />
      </Screen>
    );
  }

  if (query.error || !transaction) {
    return (
      <Screen edges={['top', 'bottom']}>
        <ScreenHeader title="Transaction" />
        <ErrorState
          message={
            query.error
              ? toUserMessage(query.error)
              : 'This transaction could not be found, or you no longer have access.'
          }
          onRetry={() => void query.refetch()}
        />
      </Screen>
    );
  }

  const isIncome = transaction.type === 'income';
  const TypeIcon = isIncome ? ArrowDownLeft : ArrowUpRight;

  return (
    <Screen edges={['top', 'bottom']}>
      <StatusBar style={colors.background === '#101310' ? 'light' : 'dark'} />
      <ScreenHeader
        title="Transaction"
        subtitle={formatDateLong(transaction.date)}
        right={
          isOwner ? (
            <IconButton
              accessibilityLabel="Edit transaction"
              onPress={() =>
                router.push({
                  pathname: '/(app)/transaction/edit/[id]',
                  params: { id: transaction.id },
                })
              }
              icon={<Pencil size={17} color={colors.ink} strokeWidth={1.7} />}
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
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View
            style={[
              styles.heroShape,
              {
                backgroundColor: isIncome ? colors.successSoft : colors.accentSoft,
              },
            ]}
          />
          <View style={styles.heroTop}>
            <View
              style={[
                styles.typeBadge,
                {
                  backgroundColor: isIncome ? colors.successSoft : colors.dangerSoft,
                },
              ]}
            >
              <TypeIcon
                size={12}
                color={isIncome ? colors.success : colors.danger}
                strokeWidth={2}
              />
              <AppText
                variant="overline"
                style={{
                  color: isIncome ? colors.success : colors.danger,
                  fontSize: 9,
                  letterSpacing: 1,
                }}
              >
                {isIncome ? 'Income' : 'Expense'}
              </AppText>
            </View>
            <CategoryIcon
              name={transaction.categoryIcon}
              color={transaction.categoryColor}
              size={20}
              containerSize={44}
            />
          </View>
          <AppText
            style={styles.amount}
            color={isIncome ? colors.success : colors.ink}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
          >
            {formatSignedAmount(transaction.amount, transaction.type)}
          </AppText>
          <AppText variant="h3" style={{ fontSize: 18, marginTop: 4 }}>
            {transaction.description}
          </AppText>
          <View style={styles.categoryLine}>
            <AppText variant="caption" color={colors.muted}>
              {transaction.categoryName}
            </AppText>
            <View style={[styles.dot, { backgroundColor: colors.borderStrong }]} />
            <AppText variant="caption" color={colors.muted}>
              {formatDateLong(transaction.date)}
            </AppText>
          </View>
        </View>

        {!isOwner ? (
          <View
            style={[
              styles.ownerBanner,
              { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
            ]}
          >
            <Lock size={16} color={colors.muted} strokeWidth={1.7} />
            <AppText variant="caption" color={colors.muted} style={{ flex: 1 }}>
              Only {transaction.ownerName} can edit or delete this transaction. You can see
              it because you share the same space.
            </AppText>
          </View>
        ) : null}

        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.ownerRow}>
            <Avatar name={transaction.ownerName} seed={transaction.userId} size={38} />
            <View style={{ flex: 1 }}>
              <AppText variant="caption" color={colors.muted}>
                Added by
              </AppText>
              <AppText variant="bodyMedium">
                {transaction.ownerName}
                {isOwner ? ' (you)' : ''}
              </AppText>
            </View>
            <View style={[styles.rolePill, { backgroundColor: colors.primarySoft }]}>
              <AppText
                variant="caption"
                color={colors.primary}
                style={{ fontSize: 9.5 }}
              >
                {isOwner ? 'Owner' : 'Shared member'}
              </AppText>
            </View>
          </View>
          <Divider />
          <View style={styles.detailRow}>
            <AppText variant="caption" color={colors.muted}>
              Category
            </AppText>
            <AppText variant="bodyMedium">{transaction.categoryName}</AppText>
          </View>
          <Divider />
          <View style={styles.detailRow}>
            <AppText variant="caption" color={colors.muted}>
              Date
            </AppText>
            <AppText variant="bodyMedium">{formatDateLong(transaction.date)}</AppText>
          </View>
          <Divider />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Copy transaction ID"
            onPress={() => void copyId()}
            style={styles.detailRow}
          >
            <AppText variant="caption" color={colors.muted}>
              Transaction ID
            </AppText>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <AppText
                style={{
                  fontFamily: 'monospace',
                  fontSize: 10.5,
                  color: colors.inkSoft,
                }}
              >
                {transaction.id.slice(0, 8)}…{transaction.id.slice(-4)}
              </AppText>
              <Copy size={12} color={colors.muted} strokeWidth={1.7} />
            </View>
          </Pressable>
        </View>

        {transaction.notes ? (
          <View
            style={[
              styles.notes,
              { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
            ]}
          >
            <AppText variant="overline" color={colors.muted}>
              Notes
            </AppText>
            <AppText variant="body" color={colors.inkSoft} style={{ marginTop: 6 }}>
              {transaction.notes}
            </AppText>
          </View>
        ) : null}

        <View style={styles.metaRow}>
          <CalendarDays size={13} color={colors.faint} strokeWidth={1.6} />
          <AppText variant="caption" color={colors.faint}>
            Recorded {formatDateLong(transaction.createdAt.slice(0, 10))}
            {transaction.updatedAt !== transaction.createdAt ? ' · edited' : ''}
          </AppText>
        </View>

        {isOwner ? (
          <View style={styles.actions}>
            <Button
              label="Edit transaction"
              variant="secondary"
              onPress={() =>
                router.push({
                  pathname: '/(app)/transaction/edit/[id]',
                  params: { id: transaction.id },
                })
              }
              icon={<Pencil size={16} color={colors.ink} strokeWidth={1.7} />}
            />
            <View style={styles.deleteRow}>
              <TextButton
                label={remove.isPending ? 'Deleting…' : 'Delete transaction'}
                onPress={confirmDelete}
                color={colors.danger}
              />
              <Trash2 size={13} color={colors.danger} strokeWidth={1.7} />
            </View>
          </View>
        ) : (
          <View style={styles.readOnlyFooter}>
            <ReceiptText size={14} color={colors.faint} strokeWidth={1.6} />
            <AppText variant="caption" color={colors.faint}>
              Read-only entry from {transaction.ownerName}
            </AppText>
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  hero: {
    borderRadius: radius.lg + 2,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.lg,
    overflow: 'hidden',
  },
  heroShape: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    right: -70,
    top: -80,
    opacity: 0.55,
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
  },
  amount: {
    fontSize: 32,
    lineHeight: 39,
    letterSpacing: -1,
    marginTop: spacing.lg,
  },
  categoryLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  dot: { width: 3, height: 3, borderRadius: 2 },
  ownerBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    padding: 12,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    marginTop: spacing.md,
  },
  card: {
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  ownerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingBottom: 14,
  },
  rolePill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    gap: 10,
  },
  notes: {
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.md,
    paddingHorizontal: 2,
  },
  actions: {
    marginTop: spacing.xl,
    gap: 8,
  },
  deleteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 4,
  },
  readOnlyFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: spacing.xl,
  },
});
