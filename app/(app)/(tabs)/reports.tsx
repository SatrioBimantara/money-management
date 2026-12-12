import { useRouter } from 'expo-router';
import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  PieChart,
  TrendingDown,
  TrendingUp,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { BarChart, DonutChart } from '@/components/charts/Charts';
import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button, IconButton } from '@/components/ui/Button';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { Screen } from '@/components/ui/Screen';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { EmptyState, ErrorState, LoadingView, ProgressBar } from '@/components/ui/States';
import { useAuth } from '@/contexts/AuthProvider';
import { useMembers, useTransactions } from '@/hooks/useData';
import {
  calculateSummary,
  categoryBreakdown,
  monthlySeries,
  summarizeByPerson,
} from '@/lib/finance';
import {
  addDays,
  addMonths,
  formatMonthShort,
  formatRangeLabel,
  getPeriodRange,
  getRecentMonths,
  todayISO,
} from '@/lib/date';
import { formatPercent, formatRupiah, formatRupiahShort } from '@/lib/format';
import { shadows, spacing, useTheme } from '@/theme';
import type { PeriodMode } from '@/lib/date';
import type { TransactionType } from '@/types/database';

type ReportTab = 'overview' | 'category' | 'person';

const PERIOD_OPTIONS: Array<{ value: PeriodMode; label: string }> = [
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: 'year', label: 'Year' },
];

export default function ReportsScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { membership, user } = useAuth();
  const spaceId = membership?.space.id;

  const [tab, setTab] = useState<ReportTab>('overview');
  const [mode, setMode] = useState<PeriodMode>('month');
  const [anchor, setAnchor] = useState(todayISO());
  const [periodOpen, setPeriodOpen] = useState(false);
  const [draftMode, setDraftMode] = useState<PeriodMode>('month');
  const [draftAnchor, setDraftAnchor] = useState(todayISO());
  const [categoryType, setCategoryType] = useState<TransactionType>('expense');

  const range = useMemo(() => getPeriodRange(anchor, mode), [anchor, mode]);
  const trendMonths = useMemo(() => getRecentMonths(anchor, 3), [anchor]);
  const trendRange = useMemo(
    () => ({
      fromDate: trendMonths[0]?.start ?? range.start,
      toDate: trendMonths[trendMonths.length - 1]?.end ?? range.end,
    }),
    [range.end, range.start, trendMonths],
  );

  const query = useTransactions(spaceId, {
    fromDate: range.start,
    toDate: range.end,
    limit: 2000,
  });
  const trendQuery = useTransactions(spaceId, {
    fromDate: trendRange.fromDate,
    toDate: trendRange.toDate,
    limit: 3000,
  });
  const membersQuery = useMembers(spaceId);

  const transactions = query.data ?? [];
  const summary = useMemo(() => calculateSummary(transactions), [transactions]);
  const people = useMemo(
    () =>
      (membersQuery.data ?? []).map((member) => ({
        id: member.user_id,
        name: member.profile.display_name,
      })),
    [membersQuery.data],
  );
  const personSummaries = useMemo(
    () => summarizeByPerson(transactions, people),
    [people, transactions],
  );
  const categories = useMemo(
    () => categoryBreakdown(transactions, categoryType),
    [categoryType, transactions],
  );
  const trend = useMemo(
    () => monthlySeries(trendQuery.data ?? [], trendMonths),
    [trendMonths, trendQuery.data],
  );

  const rangeLabel = formatRangeLabel(range, mode);
  const loading = query.isLoading && !query.data;

  const openPeriod = () => {
    setDraftMode(mode);
    setDraftAnchor(anchor);
    setPeriodOpen(true);
  };

  const draftRange = getPeriodRange(draftAnchor, draftMode);
  const shiftDraft = (direction: -1 | 1) => {
    if (draftMode === 'week') setDraftAnchor((current) => addDays(current, 7 * direction));
    else if (draftMode === 'month')
      setDraftAnchor((current) => addMonths(current, direction));
    else setDraftAnchor((current) => addMonths(current, 12 * direction));
  };

  const refresh = () => {
    void query.refetch();
    void trendQuery.refetch();
  };

  const topCategory = categories[0];

  return (
    <Screen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={query.isRefetching}
            onRefresh={refresh}
            tintColor={colors.primary}
          />
        }
      >
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <AppText variant="h1">Reports</AppText>
            <AppText variant="caption" color={colors.muted} style={{ marginTop: 2 }}>
              A considered view of your shared money
            </AppText>
          </View>
        </View>

        <View style={styles.controls}>
          <View
            style={[
              styles.periodChip,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <CalendarDays size={14} color={colors.primary} strokeWidth={1.7} />
            <View style={{ flex: 1 }}>
              <AppText variant="label" numberOfLines={1} style={{ fontSize: 12 }}>
                {rangeLabel}
              </AppText>
            </View>
            <IconButton
              accessibilityLabel="Change report period"
              onPress={openPeriod}
              icon={<ChevronDown size={14} color={colors.muted} strokeWidth={1.8} />}
              variant="plain"
              size={30}
            />
          </View>
          <SegmentedControl
            options={[
              { value: 'overview', label: 'Overview' },
              { value: 'category', label: 'Category' },
              { value: 'person', label: 'Person' },
            ]}
            value={tab}
            onChange={setTab}
            style={{ marginTop: 10 }}
          />
        </View>

        {loading ? (
          <LoadingView label="Calculating your report" />
        ) : query.error ? (
          <ErrorState
            message="This report could not be loaded."
            onRetry={() => void query.refetch()}
          />
        ) : tab === 'overview' ? (
          <>
            <View
              style={[
                styles.donutCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.donutTop}>
                <View>
                  <AppText variant="overline" color={colors.muted}>
                    Combined balance
                  </AppText>
                  <AppText
                    style={styles.balanceValue}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.7}
                  >
                    {formatRupiah(summary.balance)}
                  </AppText>
                </View>
                <View style={[styles.countPill, { backgroundColor: colors.surfaceMuted }]}>
                  <AppText variant="caption" color={colors.muted} style={{ fontSize: 9.5 }}>
                    {summary.count} entries
                  </AppText>
                </View>
              </View>

              <View style={styles.donutArea}>
                <DonutChart
                  size={176}
                  strokeWidth={16}
                  segments={[
                    { value: summary.income, color: colors.chartIncome },
                    { value: summary.expense, color: colors.chartExpense },
                  ]}
                  centerLabel="Net balance"
                  centerValue={formatRupiahShort(summary.balance)}
                />
              </View>

              <View style={styles.legendRow}>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: colors.chartIncome }]} />
                  <View style={{ flex: 1 }}>
                    <AppText variant="caption" color={colors.muted} style={{ fontSize: 10 }}>
                      Income
                    </AppText>
                    <AppText variant="amount" style={{ fontSize: 13 }}>
                      {formatRupiah(summary.income)}
                    </AppText>
                  </View>
                </View>
                <View style={styles.legendItem}>
                  <View
                    style={[styles.legendDot, { backgroundColor: colors.chartExpense }]}
                  />
                  <View style={{ flex: 1 }}>
                    <AppText variant="caption" color={colors.muted} style={{ fontSize: 10 }}>
                      Expense
                    </AppText>
                    <AppText variant="amount" style={{ fontSize: 13 }}>
                      {formatRupiah(summary.expense)}
                    </AppText>
                  </View>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: colors.sage }]} />
                  <View style={{ flex: 1 }}>
                    <AppText variant="caption" color={colors.muted} style={{ fontSize: 10 }}>
                      Savings rate
                    </AppText>
                    <AppText variant="amount" style={{ fontSize: 13 }}>
                      {formatPercent(
                        summary.income > 0
                          ? ((summary.income - summary.expense) / summary.income) * 100
                          : null,
                      )}
                    </AppText>
                  </View>
                </View>
              </View>
            </View>

            <View style={styles.statRow}>
              <View
                style={[
                  styles.statCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <View style={[styles.statIcon, { backgroundColor: colors.successSoft }]}>
                  <TrendingUp size={15} color={colors.success} strokeWidth={1.8} />
                </View>
                <AppText variant="caption" color={colors.muted}>
                  Total income
                </AppText>
                <AppText variant="amount" style={{ fontSize: 15 }}>
                  {formatRupiah(summary.income)}
                </AppText>
              </View>
              <View
                style={[
                  styles.statCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <View style={[styles.statIcon, { backgroundColor: colors.dangerSoft }]}>
                  <TrendingDown size={15} color={colors.danger} strokeWidth={1.8} />
                </View>
                <AppText variant="caption" color={colors.muted}>
                  Total expense
                </AppText>
                <AppText variant="amount" style={{ fontSize: 15 }}>
                  {formatRupiah(summary.expense)}
                </AppText>
              </View>
            </View>

            <View style={styles.sectionHeader}>
              <AppText variant="h3">Income & expense</AppText>
              <AppText variant="caption" color={colors.muted}>
                Last 3 months
              </AppText>
            </View>
            <View
              style={[
                styles.chartCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <BarChart
                data={trend.map((month) => ({
                  label: formatMonthShort(month.start),
                  income: month.income,
                  expense: month.expense,
                }))}
              />
              <View style={styles.chartLegend}>
                <View style={styles.legendInline}>
                  <View style={[styles.legendDotSmall, { backgroundColor: colors.chartIncome }]} />
                  <AppText variant="caption" color={colors.muted} style={{ fontSize: 10 }}>
                    Income
                  </AppText>
                </View>
                <View style={styles.legendInline}>
                  <View
                    style={[styles.legendDotSmall, { backgroundColor: colors.chartExpense }]}
                  />
                  <AppText variant="caption" color={colors.muted} style={{ fontSize: 10 }}>
                    Expense
                  </AppText>
                </View>
              </View>
            </View>

            <View style={styles.sectionHeader}>
              <AppText variant="h3">Member summary</AppText>
              <AppText variant="caption" color={colors.muted}>
                {mode === 'week' ? 'This week' : mode === 'year' ? 'This year' : 'This month'}
              </AppText>
            </View>
            <View
              style={[
                styles.memberCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              {personSummaries.length === 0 ? (
                <EmptyState
                  icon={<PieChart size={22} color={colors.primary} strokeWidth={1.5} />}
                  title="No members yet"
                  message="Invite your partner to see individual insights side by side."
                />
              ) : (
                personSummaries.map((person, index) => {
                  const share =
                    summary.income + summary.expense > 0
                      ? ((person.income + person.expense) /
                          (summary.income + summary.expense)) *
                        100
                      : 0;
                  return (
                    <View key={person.userId}>
                      <View style={styles.memberRow}>
                        <Avatar name={person.name} seed={person.userId} size={36} />
                        <View style={{ flex: 1 }}>
                          <View style={styles.memberNameRow}>
                            <AppText variant="bodyMedium">
                              {person.userId === user?.id ? 'You' : person.name}
                            </AppText>
                            <AppText variant="caption" color={colors.muted} style={{ fontSize: 10 }}>
                              {formatPercent(share)} of activity
                            </AppText>
                          </View>
                          <View style={styles.memberAmounts}>
                            <AppText variant="caption" color={colors.success} style={{ fontSize: 10.5 }}>
                              +{formatRupiah(person.income)}
                            </AppText>
                            <AppText variant="caption" color={colors.danger} style={{ fontSize: 10.5 }}>
                              -{formatRupiah(person.expense)}
                            </AppText>
                          </View>
                        </View>
                        <AppText variant="amount" style={{ fontSize: 13.5 }}>
                          {formatRupiah(person.balance)}
                        </AppText>
                      </View>
                      {index < personSummaries.length - 1 ? (
                        <View style={[styles.divider, { backgroundColor: colors.border }]} />
                      ) : null}
                    </View>
                  );
                })
              )}
            </View>
          </>
        ) : tab === 'category' ? (
          <>
            <View style={styles.categoryHeader}>
              <View style={{ flex: 1 }}>
                <AppText variant="h2" style={{ fontSize: 21 }}>
                  By category
                </AppText>
                <AppText variant="caption" color={colors.muted} style={{ marginTop: 2 }}>
                  Where the money went this period
                </AppText>
              </View>
            </View>
            <SegmentedControl
              options={[
                { value: 'expense', label: 'Expenses' },
                { value: 'income', label: 'Income' },
              ]}
              value={categoryType}
              onChange={setCategoryType}
              style={{ marginBottom: spacing.md }}
            />
            {categories.length === 0 ? (
              <EmptyState
                icon={<PieChart size={24} color={colors.primary} strokeWidth={1.5} />}
                title="No category data"
                message={`There are no ${categoryType} transactions in this period yet.`}
                actionLabel="Add transaction"
                onAction={() => router.push('/transaction/new')}
              />
            ) : (
              <>
                <View
                  style={[
                    styles.categoryTotal,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <View>
                    <AppText variant="overline" color={colors.muted}>
                      {categoryType === 'expense' ? 'Total expenses' : 'Total income'}
                    </AppText>
                    <AppText variant="amount" style={{ fontSize: 24, marginTop: 2 }}>
                      {formatRupiah(
                        categoryType === 'expense' ? summary.expense : summary.income,
                      )}
                    </AppText>
                  </View>
                  <View style={[styles.topCategoryPill, { backgroundColor: colors.primarySoft }]}>
                    <AppText variant="caption" color={colors.primary} style={{ fontSize: 9.5 }}>
                      Top · {topCategory?.name ?? '—'}
                    </AppText>
                  </View>
                </View>
                <View
                  style={[
                    styles.categoryList,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  {categories.map((category, index) => (
                    <View key={category.categoryId}>
                      <View style={styles.categoryRow}>
                        <CategoryIcon
                          name={category.icon}
                          color={category.color}
                          size={17}
                          containerSize={38}
                        />
                        <View style={{ flex: 1 }}>
                          <View style={styles.categoryNameRow}>
                            <AppText variant="bodyMedium" style={{ flex: 1 }}>
                              {category.name}
                            </AppText>
                            <AppText variant="amount" style={{ fontSize: 12.5 }}>
                              {formatRupiah(category.total)}
                            </AppText>
                          </View>
                          <View style={{ marginTop: 6 }}>
                            <ProgressBar
                              progress={category.share}
                              color={category.color}
                              height={4}
                            />
                          </View>
                          <AppText variant="caption" color={colors.muted} style={{ fontSize: 9.5, marginTop: 4 }}>
                            {formatPercent(category.share)} · {category.count}{' '}
                            {category.count === 1 ? 'entry' : 'entries'}
                          </AppText>
                        </View>
                      </View>
                      {index < categories.length - 1 ? (
                        <View style={[styles.divider, { backgroundColor: colors.border, marginLeft: 68 }]} />
                      ) : null}
                    </View>
                  ))}
                </View>
              </>
            )}
          </>
        ) : (
          <>
            <View style={styles.categoryHeader}>
              <View style={{ flex: 1 }}>
                <AppText variant="h2" style={{ fontSize: 21 }}>
                  By person
                </AppText>
                <AppText variant="caption" color={colors.muted} style={{ marginTop: 2 }}>
                  Shared visibility, individual ownership
                </AppText>
              </View>
            </View>
            {personSummaries.length === 0 ? (
              <EmptyState
                icon={<PieChart size={24} color={colors.primary} strokeWidth={1.5} />}
                title="No member insights"
                message="Once your shared space has members, their individual summaries appear here."
              />
            ) : (
              personSummaries.map((person) => (
                <View
                  key={person.userId}
                  style={[
                    styles.personReportCard,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <View style={styles.personReportHeader}>
                    <Avatar name={person.name} seed={person.userId} size={42} />
                    <View style={{ flex: 1 }}>
                      <AppText variant="h3">{person.name}</AppText>
                      <AppText variant="caption" color={colors.muted}>
                        {person.userId === user?.id ? 'Your personal ledger' : 'Partner ledger'}
                      </AppText>
                    </View>
                    <View
                      style={[
                        styles.netPill,
                        {
                          backgroundColor:
                            person.balance >= 0 ? colors.successSoft : colors.dangerSoft,
                        },
                      ]}
                    >
                      <AppText
                        variant="caption"
                        color={person.balance >= 0 ? colors.success : colors.danger}
                        style={{ fontSize: 9.5 }}
                      >
                        Net · {formatRupiah(person.balance)}
                      </AppText>
                    </View>
                  </View>
                  <View style={styles.personStats}>
                    <View style={{ flex: 1 }}>
                      <AppText variant="overline" color={colors.muted}>
                        Income
                      </AppText>
                      <AppText variant="amount" color={colors.success} style={{ fontSize: 15 }}>
                        {formatRupiah(person.income)}
                      </AppText>
                    </View>
                    <View style={{ flex: 1 }}>
                      <AppText variant="overline" color={colors.muted}>
                        Expense
                      </AppText>
                      <AppText variant="amount" color={colors.danger} style={{ fontSize: 15 }}>
                        {formatRupiah(person.expense)}
                      </AppText>
                    </View>
                  </View>
                  <View style={[styles.divider, { backgroundColor: colors.border }]} />
                  <View style={styles.personFooter}>
                    <AppText variant="caption" color={colors.muted}>
                      {person.count} {person.count === 1 ? 'transaction' : 'transactions'} in
                      this period
                    </AppText>
                    <Button
                      label="View details"
                      variant="ghost"
                      size="sm"
                      fullWidth={false}
                      onPress={() =>
                        router.push({
                          pathname: '/(app)/person/[id]',
                          params: { id: person.userId, month: anchor, mode },
                        })
                      }
                    />
                  </View>
                </View>
              ))
            )}
          </>
        )}
      </ScrollView>

      <BottomSheet
        visible={periodOpen}
        onClose={() => setPeriodOpen(false)}
        title="Report period"
        subtitle="Compare a week, month, or the full year."
      >
        <AppText variant="label" color={colors.muted} style={styles.filterLabel}>
          Range type
        </AppText>
        <SegmentedControl
          options={PERIOD_OPTIONS}
          value={draftMode}
          onChange={setDraftMode}
        />
        <View style={styles.periodNav}>
          <IconButton
            accessibilityLabel="Previous period"
            onPress={() => shiftDraft(-1)}
            icon={<ChevronLeft size={18} color={colors.ink} strokeWidth={1.7} />}
            variant="plain"
          />
          <View style={{ alignItems: 'center', flex: 1 }}>
            <AppText variant="bodyMedium" align="center">
              {formatRangeLabel(draftRange, draftMode)}
            </AppText>
            <AppText variant="caption" color={colors.muted}>
              {draftRange.start} — {draftRange.end}
            </AppText>
          </View>
          <IconButton
            accessibilityLabel="Next period"
            onPress={() => shiftDraft(1)}
            icon={<ChevronRight size={18} color={colors.ink} strokeWidth={1.7} />}
            variant="plain"
          />
        </View>
        <Button
          label="Jump to current period"
          variant="secondary"
          onPress={() => setDraftAnchor(todayISO())}
          style={{ marginTop: spacing.sm }}
        />
        <Button
          label="Apply period"
          onPress={() => {
            setMode(draftMode);
            setAnchor(draftAnchor);
            setPeriodOpen(false);
          }}
          style={{ marginTop: 10 }}
        />
      </BottomSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: 110,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  controls: { marginBottom: spacing.md },
  periodChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    borderRadius: 999,
    borderWidth: 1,
    paddingLeft: 12,
    paddingRight: 2,
    height: 38,
  },
  donutCard: {
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.md,
    ...(shadows.card as object),
  },
  donutTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  balanceValue: {
    fontSize: 25,
    lineHeight: 31,
    letterSpacing: -0.7,
    marginTop: 2,
  },
  countPill: {
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  donutArea: {
    alignItems: 'center',
    marginVertical: spacing.sm,
  },
  legendRow: {
    flexDirection: 'row',
    gap: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(0,0,0,0.06)',
    paddingTop: 12,
  },
  legendItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  legendDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 4,
  },
  statRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  statCard: {
    flex: 1,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 13,
    gap: 3,
  },
  statIcon: {
    width: 28,
    height: 28,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: spacing.xl,
    marginBottom: 10,
  },
  chartCard: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.md,
  },
  chartLegend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 14,
    marginTop: 4,
  },
  legendInline: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDotSmall: { width: 5, height: 5, borderRadius: 3 },
  memberCard: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    paddingHorizontal: spacing.md,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 13,
  },
  memberNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  memberAmounts: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 2,
  },
  divider: { height: StyleSheet.hairlineWidth },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  categoryTotal: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 10,
  },
  topCategoryPill: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  categoryList: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    paddingHorizontal: spacing.md,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 12,
  },
  categoryNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  personReportCard: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.md,
    marginBottom: 10,
  },
  personReportHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  netPill: {
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  personStats: {
    flexDirection: 'row',
    gap: 12,
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },
  personFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 6,
    gap: 8,
  },
  filterLabel: {
    marginTop: spacing.xs,
    marginBottom: 8,
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  periodNav: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
});
