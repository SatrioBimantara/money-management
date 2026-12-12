import { useLocalSearchParams, useRouter } from 'expo-router';
import { CalendarDays, ChevronLeft, ChevronRight, ReceiptText } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { DonutChart } from '@/components/charts/Charts';
import { TransactionRow } from '@/components/transactions/TransactionRow';
import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { Button, IconButton } from '@/components/ui/Button';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { ScreenHeader } from '@/components/ui/Headers';
import { MonthPicker } from '@/components/ui/MonthPicker';
import { Divider, Screen } from '@/components/ui/Screen';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { EmptyState, ErrorState, LoadingView, ProgressBar } from '@/components/ui/States';
import { useAuth } from '@/contexts/AuthProvider';
import { useMembers, useTransactions } from '@/hooks/useData';
import { calculateSummary, categoryBreakdown } from '@/lib/finance';
import {
  addDays,
  addMonths,
  formatMonthYear,
  formatRangeLabel,
  getPeriodRange,
  todayISO,
} from '@/lib/date';
import { formatRupiah, formatRupiahShort } from '@/lib/format';
import { spacing, useTheme } from '@/theme';
import type { PeriodMode } from '@/lib/date';

export default function PersonReportScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { id, month, mode: initialMode } = useLocalSearchParams<{
    id: string;
    month?: string;
    mode?: PeriodMode;
  }>();
  const { membership } = useAuth();
  const spaceId = membership?.space.id;
  const [mode, setMode] = useState<PeriodMode>(
    initialMode === 'week' || initialMode === 'year' ? initialMode : 'month',
  );
  const [anchor, setAnchor] = useState(month ?? todayISO());
  const [monthOpen, setMonthOpen] = useState(false);

  const membersQuery = useMembers(spaceId);
  const member = (membersQuery.data ?? []).find((item) => item.user_id === id);
  const name = member?.profile.display_name ?? 'Member';

  const range = useMemo(() => getPeriodRange(anchor, mode), [anchor, mode]);
  const query = useTransactions(spaceId, {
    ownerId: id,
    fromDate: range.start,
    toDate: range.end,
    limit: 2000,
  });
  const transactions = query.data ?? [];
  const summary = useMemo(() => calculateSummary(transactions), [transactions]);
  const categories = useMemo(
    () => categoryBreakdown(transactions, 'expense'),
    [transactions],
  );

  const shiftPeriod = (direction: -1 | 1) => {
    if (mode === 'week') setAnchor((current) => addDays(current, 7 * direction));
    else if (mode === 'month') setAnchor((current) => addMonths(current, direction));
    else setAnchor((current) => addMonths(current, 12 * direction));
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader
        title={`${name.split(' ')[0]}'s report`}
        subtitle="Individual ledger inside the shared space"
      />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={query.isRefetching}
            onRefresh={() => void query.refetch()}
            tintColor={colors.primary}
          />
        }
      >
        <View style={styles.personHeader}>
          <Avatar name={name} seed={id} size={58} />
          <View style={{ flex: 1 }}>
            <AppText variant="h2" style={{ fontSize: 23 }}>
              {name}
            </AppText>
            <AppText variant="caption" color={colors.muted}>
              Shared member · {membersQuery.data?.length ?? 1} in this space
            </AppText>
          </View>
        </View>

        <SegmentedControl
          options={[
            { value: 'week', label: 'Week' },
            { value: 'month', label: 'Month' },
            { value: 'year', label: 'Year' },
          ]}
          value={mode}
          onChange={setMode}
        />

        <View style={styles.periodRow}>
          <IconButton
            accessibilityLabel="Previous period"
            onPress={() => shiftPeriod(-1)}
            icon={<ChevronLeft size={17} color={colors.ink} strokeWidth={1.7} />}
            variant="plain"
            size={36}
          />
          <Button
            label={formatRangeLabel(range, mode)}
            variant="secondary"
            size="sm"
            fullWidth={false}
            onPress={() => setMonthOpen(true)}
            style={{ flex: 1, borderColor: colors.border }}
            icon={<CalendarDays size={14} color={colors.primary} strokeWidth={1.7} />}
          />
          <IconButton
            accessibilityLabel="Next period"
            onPress={() => shiftPeriod(1)}
            icon={<ChevronRight size={17} color={colors.ink} strokeWidth={1.7} />}
            variant="plain"
            size={36}
          />
        </View>

        {query.isLoading && !query.data ? (
          <LoadingView label="Loading personal report" />
        ) : query.error ? (
          <ErrorState
            message="This member's report could not be loaded."
            onRetry={() => void query.refetch()}
          />
        ) : (
          <>
            <View
              style={[
                styles.summaryCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <DonutChart
                size={156}
                strokeWidth={15}
                segments={[
                  { value: summary.income, color: colors.chartIncome },
                  { value: summary.expense, color: colors.chartExpense },
                ]}
                centerLabel="Net balance"
                centerValue={formatRupiahShort(summary.balance)}
              />
              <View style={styles.summarySide}>
                <View style={styles.summaryStat}>
                  <View style={[styles.statDot, { backgroundColor: colors.chartIncome }]} />
                  <AppText variant="caption" color={colors.muted}>
                    Income
                  </AppText>
                  <AppText variant="amount" style={{ fontSize: 13.5 }}>
                    {formatRupiah(summary.income)}
                  </AppText>
                </View>
                <View style={styles.summaryStat}>
                  <View style={[styles.statDot, { backgroundColor: colors.chartExpense }]} />
                  <AppText variant="caption" color={colors.muted}>
                    Expense
                  </AppText>
                  <AppText variant="amount" style={{ fontSize: 13.5 }}>
                    {formatRupiah(summary.expense)}
                  </AppText>
                </View>
                <View style={styles.summaryStat}>
                  <View style={[styles.statDot, { backgroundColor: colors.sage }]} />
                  <AppText variant="caption" color={colors.muted}>
                    Entries
                  </AppText>
                  <AppText variant="amount" style={{ fontSize: 13.5 }}>
                    {summary.count}
                  </AppText>
                </View>
              </View>
            </View>

            <View style={styles.sectionHeader}>
              <AppText variant="h3">Category breakdown</AppText>
              <AppText variant="caption" color={colors.muted}>
                Expenses
              </AppText>
            </View>
            {categories.length === 0 ? (
              <EmptyState
                icon={<ReceiptText size={22} color={colors.primary} strokeWidth={1.5} />}
                title="No expenses this period"
                message="This member has no expense entries in the selected period."
              />
            ) : (
              <View
                style={[
                  styles.categoryCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                {categories.map((category, index) => (
                  <View key={category.categoryId}>
                    <View style={styles.categoryRow}>
                      <CategoryIcon
                        name={category.icon}
                        color={category.color}
                        size={16}
                        containerSize={34}
                      />
                      <View style={{ flex: 1 }}>
                        <View style={styles.categoryTop}>
                          <AppText variant="bodyMedium" style={{ flex: 1 }}>
                            {category.name}
                          </AppText>
                          <AppText variant="amount" style={{ fontSize: 12 }}>
                            {formatRupiah(category.total)}
                          </AppText>
                        </View>
                        <View style={{ marginTop: 5 }}>
                          <ProgressBar
                            progress={category.share}
                            color={category.color}
                            height={3.5}
                          />
                        </View>
                      </View>
                    </View>
                    {index < categories.length - 1 ? (
                      <Divider inset={52} />
                    ) : null}
                  </View>
                ))}
              </View>
            )}

            <View style={styles.sectionHeader}>
              <AppText variant="h3">Transactions</AppText>
              <AppText variant="caption" color={colors.muted}>
                {transactions.length} entries
              </AppText>
            </View>
            {transactions.length === 0 ? (
              <EmptyState
                title="Nothing recorded"
                message="No transactions from this member in the selected period."
                actionLabel="Back to reports"
                onAction={() => router.back()}
              />
            ) : (
              <View
                style={[
                  styles.transactionCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                {transactions.map((transaction, index) => (
                  <View key={transaction.id}>
                    <TransactionRow
                      transaction={transaction}
                      showOwner={false}
                      onPress={() =>
                        router.push({
                          pathname: '/(app)/transaction/[id]',
                          params: { id: transaction.id },
                        })
                      }
                    />
                    {index < transactions.length - 1 ? (
                      <Divider inset={spacing.lg + 51} />
                    ) : null}
                  </View>
                ))}
              </View>
            )}
          </>
        )}
      </ScrollView>

      <MonthPicker
        visible={monthOpen}
        selectedDate={anchor}
        onSelect={setAnchor}
        onClose={() => setMonthOpen(false)}
        title={mode === 'month' ? 'Choose a month' : 'Jump to a month'}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  personHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: spacing.lg,
  },
  periodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 10,
    marginBottom: spacing.md,
  },
  summaryCard: {
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  summarySide: {
    flex: 1,
    gap: 10,
  },
  summaryStat: {
    gap: 1,
  },
  statDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    marginBottom: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: spacing.xl,
    marginBottom: 10,
  },
  categoryCard: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.md,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
  },
  categoryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  transactionCard: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
});
