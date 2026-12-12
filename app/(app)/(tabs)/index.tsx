import { useRouter } from 'expo-router';
import {
  CalendarDays,
  ChevronDown,
  Plus,
  ReceiptText,
  ArrowRight,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { BalanceCard } from '@/components/dashboard/BalanceCard';
import { PersonFinanceCard, TransactionRow } from '@/components/transactions/TransactionRow';
import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { Divider, Screen } from '@/components/ui/Screen';
import { EmptyState, ErrorState, LoadingView } from '@/components/ui/States';
import { MonthPicker } from '@/components/ui/MonthPicker';
import { useAuth } from '@/contexts/AuthProvider';
import { useMembers, useTransactions } from '@/hooks/useData';
import {
  calculateSummary,
  dailyBalanceSeries,
  summarizeByPerson,
} from '@/lib/finance';
import {
  formatMonthYear,
  getPeriodRange,
  getPreviousPeriodRange,
  todayISO,
} from '@/lib/date';
import { firstName, formatPercent } from '@/lib/format';
import { shadows, spacing, useTheme } from '@/theme';

export default function HomeScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { profile, user, membership } = useAuth();
  const [anchor, setAnchor] = useState(todayISO());
  const [monthOpen, setMonthOpen] = useState(false);

  const spaceId = membership?.space.id;
  const range = useMemo(() => getPeriodRange(anchor, 'month'), [anchor]);
  const previousRange = useMemo(() => getPreviousPeriodRange(anchor, 'month'), [anchor]);

  const currentQuery = useTransactions(spaceId, {
    fromDate: range.start,
    toDate: range.end,
  });
  const previousQuery = useTransactions(spaceId, {
    fromDate: previousRange.start,
    toDate: previousRange.end,
  });
  const membersQuery = useMembers(spaceId);

  const transactions = currentQuery.data ?? [];
  const previousTransactions = previousQuery.data ?? [];
  const members = useMemo(() => {
    const fromServer = membersQuery.data ?? [];
    if (fromServer.length > 0) return fromServer;
    if (!membership) return [];
    return [
      {
        id: membership.member.id,
        space_id: membership.space.id,
        user_id: membership.member.user_id,
        role: membership.member.role,
        joined_at: membership.member.joined_at,
        profile: profile ?? {
          id: user?.id ?? '',
          display_name: user?.email?.split('@')[0] ?? 'You',
          created_at: '',
          updated_at: '',
        },
      },
    ];
  }, [membersQuery.data, membership, profile, user]);

  const people = useMemo(
    () =>
      members.map((member) => ({
        id: member.user_id,
        name: member.profile.display_name,
      })),
    [members],
  );

  const orderedPeople = useMemo(() => {
    const currentUserId = user?.id;
    return [...people].sort((left, right) => {
      if (left.id === currentUserId) return -1;
      if (right.id === currentUserId) return 1;
      return left.name.localeCompare(right.name);
    });
  }, [people, user?.id]);

  const summary = useMemo(() => calculateSummary(transactions), [transactions]);
  const previousSummary = useMemo(
    () => calculateSummary(previousTransactions),
    [previousTransactions],
  );
  const personSummaries = useMemo(
    () => summarizeByPerson(transactions, people),
    [transactions, people],
  );
  const previousPersonSummaries = useMemo(
    () => summarizeByPerson(previousTransactions, people),
    [previousTransactions, people],
  );
  const balanceSeries = useMemo(
    () => dailyBalanceSeries(transactions, range),
    [transactions, range],
  );

  const name = profile?.display_name ?? user?.email?.split('@')[0] ?? 'there';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const loading = currentQuery.isLoading && !currentQuery.data;
  const error = currentQuery.error ?? previousQuery.error;

  const refresh = () => {
    void currentQuery.refetch();
    void previousQuery.refetch();
    void membersQuery.refetch();
  };

  const balanceChange =
    previousSummary.count > 0 && summary.count > 0
      ? previousSummary.balance === 0
        ? null
        : ((summary.balance - previousSummary.balance) /
            Math.abs(previousSummary.balance)) *
          100
      : null;

  return (
    <Screen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={currentQuery.isRefetching}
            onRefresh={refresh}
            tintColor={colors.primary}
          />
        }
      >
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <AppText variant="caption" color={colors.muted}>
              {greeting},
            </AppText>
            <AppText variant="h1" style={{ marginTop: 1 }}>
              {firstName(name)}{' '}
              <AppText variant="h2" style={{ fontSize: 23 }}>
                👋
              </AppText>
            </AppText>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open your profile"
            onPress={() => router.push('/(app)/settings/profile')}
          >
            <Avatar name={name} seed={user?.id ?? name} size={44} ring />
          </Pressable>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Selected month ${formatMonthYear(anchor)}. Tap to change.`}
          onPress={() => setMonthOpen(true)}
          style={[
            styles.monthChip,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <CalendarDays size={14} color={colors.primary} strokeWidth={1.7} />
          <AppText variant="label" style={{ fontSize: 12 }}>
            {formatMonthYear(anchor)}
          </AppText>
          <ChevronDown size={13} color={colors.muted} strokeWidth={1.8} />
        </Pressable>

        {loading ? (
          <LoadingView label="Opening your ledger" />
        ) : error ? (
          <ErrorState
            message="We could not load your overview."
            onRetry={() => {
              void currentQuery.refetch();
              void previousQuery.refetch();
            }}
          />
        ) : (
          <>
            <BalanceCard
              balance={summary.balance}
              change={balanceChange}
              points={balanceSeries}
              monthLabel={formatMonthYear(anchor).split(' ')[0] ?? ''}
              income={summary.income}
              expense={summary.expense}
            />

            <View style={styles.personRow}>
              {orderedPeople.slice(0, 2).map((person) => {
                const personSummary = personSummaries.find(
                  (item) => item.userId === person.id,
                );
                const prev = previousPersonSummaries.find(
                  (item) => item.userId === person.id,
                );
                const change =
                  prev && prev.count > 0 && personSummary && personSummary.count > 0
                    ? prev.balance === 0
                      ? null
                      : ((personSummary.balance - prev.balance) /
                          Math.abs(prev.balance)) *
                        100
                    : null;
                const isYou = person.id === user?.id;
                return (
                  <PersonFinanceCard
                    key={person.id}
                    name={person.name}
                    label={isYou ? 'Your Finance' : `${firstName(person.name)}'s Finance`}
                    balance={personSummary?.balance ?? 0}
                    change={change}
                    onPress={() =>
                      router.push({
                        pathname: '/(app)/person/[id]',
                        params: { id: person.id, month: anchor },
                      })
                    }
                    accent={colors.primary}
                  />
                );
              })}
            </View>

            <View style={styles.sectionHeader}>
              <View>
                <AppText variant="h3">Recent Transactions</AppText>
                <AppText variant="caption" color={colors.muted}>
                  {summary.count === 0
                    ? 'Nothing recorded this month'
                    : `${summary.count} ${summary.count === 1 ? 'entry' : 'entries'} this month`}
                </AppText>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="See all transactions"
                onPress={() => router.push('/(app)/(tabs)/transactions')}
                style={styles.seeAll}
              >
                <AppText variant="label" color={colors.primary} style={{ fontSize: 12 }}>
                  See All
                </AppText>
                <ArrowRight size={13} color={colors.primary} strokeWidth={1.8} />
              </Pressable>
            </View>

            <View
              style={[
                styles.listCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              {transactions.length === 0 ? (
                <EmptyState
                  icon={<ReceiptText size={24} color={colors.primary} strokeWidth={1.5} />}
                  title="A clean page"
                  message="No transactions in this month yet. Add your first entry and the shared overview will take shape."
                  actionLabel="Add transaction"
                  onAction={() => router.push('/transaction/new')}
                />
              ) : (
                transactions.slice(0, 5).map((transaction, index) => (
                  <View key={transaction.id}>
                    <TransactionRow
                      transaction={transaction}
                      onPress={() =>
                        router.push({
                          pathname: '/(app)/transaction/[id]',
                          params: { id: transaction.id },
                        })
                      }
                    />
                    {index < Math.min(transactions.length, 5) - 1 ? (
                      <Divider inset={spacing.lg + 51} />
                    ) : null}
                  </View>
                ))
              )}
            </View>

            {summary.count > 0 ? (
              <View style={styles.insightRow}>
                <View style={[styles.insightDot, { backgroundColor: colors.sage }]} />
                <AppText variant="caption" color={colors.muted} style={{ flex: 1 }}>
                  Combined balance is{' '}
                  <AppText variant="caption" color={colors.inkSoft}>
                    {formatPercent(
                      summary.income > 0
                        ? ((summary.income - summary.expense) / summary.income) * 100
                        : null,
                    )}
                  </AppText>{' '}
                  of this month&apos;s income after expenses.
                </AppText>
              </View>
            ) : null}
          </>
        )}
      </ScrollView>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add transaction"
        onPress={() => router.push('/transaction/new')}
        style={({ pressed }) => [
          styles.fab,
          {
            backgroundColor: colors.primary,
            opacity: pressed ? 0.85 : 1,
            ...(shadows.floating as object),
          },
        ]}
      >
        <Plus size={24} color={colors.onPrimary} strokeWidth={1.7} />
      </Pressable>

      <MonthPicker
        visible={monthOpen}
        selectedDate={anchor}
        onSelect={setAnchor}
        onClose={() => setMonthOpen(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: 120,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
  },
  monthChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 11,
    height: 33,
    marginBottom: spacing.md,
  },
  personRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: spacing.xl,
    marginBottom: 10,
  },
  seeAll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
  },
  listCard: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  insightRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    marginTop: spacing.md,
    paddingHorizontal: 2,
  },
  insightDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    marginTop: 6,
  },
  fab: {
    position: 'absolute',
    right: spacing.lg,
    bottom: 18,
    width: 54,
    height: 54,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
