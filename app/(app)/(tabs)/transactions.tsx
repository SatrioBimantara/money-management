import { useRouter } from 'expo-router';
import {
  Check,
  Plus,
  ReceiptText,
  RotateCcw,
  Search as SearchIcon,
  SlidersHorizontal,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { TransactionRow } from '@/components/transactions/TransactionRow';
import { AppText } from '@/components/ui/AppText';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { Chip, SegmentedControl } from '@/components/ui/SegmentedControl';
import { IconButton } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { SearchBar } from '@/components/ui/SearchBar';
import { EmptyState, ErrorState, LoadingView } from '@/components/ui/States';
import { useAuth } from '@/contexts/AuthProvider';
import { useCategories, useMembers, useTransactions } from '@/hooks/useData';
import {
  addMonths,
  endOfMonth,
  formatDateShort,
  formatDayLabel,
  startOfMonth,
  todayISO,
} from '@/lib/date';
import { formatRupiah } from '@/lib/format';
import { shadows, spacing, useTheme } from '@/theme';
import type { Transaction, TransactionType } from '@/types/database';

type DatePreset = 'all' | 'thisMonth' | 'lastMonth' | 'thisYear';

const DATE_PRESETS: Array<{ value: DatePreset; label: string }> = [
  { value: 'all', label: 'All time' },
  { value: 'thisMonth', label: 'This month' },
  { value: 'lastMonth', label: 'Last month' },
  { value: 'thisYear', label: 'This year' },
];

export default function TransactionsScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { membership, user } = useAuth();
  const spaceId = membership?.space.id;
  const { data: members } = useMembers(spaceId);
  const { data: categories } = useCategories(spaceId);

  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [ownerId, setOwnerId] = useState<string>('all');
  const [type, setType] = useState<TransactionType | 'all'>('all');
  const [categoryId, setCategoryId] = useState<string>('all');
  const [datePreset, setDatePreset] = useState<DatePreset>('all');
  const [filterOpen, setFilterOpen] = useState(false);
  const [draftType, setDraftType] = useState<TransactionType | 'all'>('all');
  const [draftCategory, setDraftCategory] = useState('all');
  const [draftDate, setDraftDate] = useState<DatePreset>('all');

  const dateFilters = useMemo(() => {
    const today = todayISO();
    const thisMonth = startOfMonth(today);
    if (datePreset === 'thisMonth') {
      return { fromDate: thisMonth, toDate: today };
    }
    if (datePreset === 'lastMonth') {
      const start = startOfMonth(addMonths(thisMonth, -1));
      return { fromDate: start, toDate: endOfMonth(start) };
    }
    if (datePreset === 'thisYear') {
      return { fromDate: `${today.slice(0, 4)}-01-01`, toDate: today };
    }
    return {};
  }, [datePreset]);

  const query = useTransactions(spaceId, {
    ...dateFilters,
    ownerId: ownerId === 'all' ? undefined : ownerId,
    type: type === 'all' ? undefined : type,
    categoryId: categoryId === 'all' ? undefined : categoryId,
    limit: 500,
  });

  const transactions = query.data ?? [];

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return transactions;
    return transactions.filter(
      (transaction) =>
        transaction.description.toLowerCase().includes(term) ||
        transaction.categoryName.toLowerCase().includes(term) ||
        transaction.ownerName.toLowerCase().includes(term) ||
        (transaction.notes ?? '').toLowerCase().includes(term),
    );
  }, [search, transactions]);

  const groups = useMemo(() => {
    const map = new Map<string, Transaction[]>();
    for (const transaction of filtered) {
      const list = map.get(transaction.date) ?? [];
      list.push(transaction);
      map.set(transaction.date, list);
    }
    return Array.from(map.entries()).sort(([left], [right]) => right.localeCompare(left));
  }, [filtered]);

  const activeFilterCount =
    (type === 'all' ? 0 : 1) +
    (categoryId === 'all' ? 0 : 1) +
    (datePreset === 'all' ? 0 : 1);

  const ownerOptions = useMemo(() => {
    const options = [{ value: 'all', label: 'All' }];
    for (const member of members ?? []) {
      const isYou = member.user_id === user?.id;
      options.push({
        value: member.user_id,
        label: isYou ? 'You' : member.profile.display_name.split(' ')[0] ?? 'Member',
      });
    }
    return options;
  }, [members, user?.id]);

  const openFilters = () => {
    setDraftType(type);
    setDraftCategory(categoryId);
    setDraftDate(datePreset);
    setFilterOpen(true);
  };

  const applyFilters = () => {
    setType(draftType);
    setCategoryId(draftCategory);
    setDatePreset(draftDate);
    setFilterOpen(false);
  };

  const resetFilters = () => {
    setDraftType('all');
    setDraftCategory('all');
    setDraftDate('all');
  };

  const selectedCategory = categories?.find((category) => category.id === categoryId);

  return (
    <Screen>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <AppText variant="h1">Transactions</AppText>
          <AppText variant="caption" color={colors.muted} style={{ marginTop: 2 }}>
            {filtered.length} {filtered.length === 1 ? 'entry' : 'entries'}
            {ownerId !== 'all'
              ? ` · ${ownerOptions.find((option) => option.value === ownerId)?.label ?? ''}`
              : ''}
          </AppText>
        </View>
        <IconButton
          accessibilityLabel={searchOpen ? 'Close search' : 'Search transactions'}
          onPress={() => {
            setSearchOpen((current) => !current);
            if (searchOpen) setSearch('');
          }}
          icon={
            <SearchIcon
              size={18}
              color={searchOpen ? colors.primary : colors.ink}
              strokeWidth={1.7}
            />
          }
        />
        <View style={{ width: 6 }} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Filter transactions${activeFilterCount ? `, ${activeFilterCount} active` : ''}`}
          onPress={openFilters}
          style={[
            styles.filterButton,
            {
              backgroundColor: activeFilterCount ? colors.primary : colors.surface,
              borderColor: activeFilterCount ? colors.primary : colors.border,
            },
          ]}
        >
          <SlidersHorizontal
            size={17}
            color={activeFilterCount ? colors.onPrimary : colors.ink}
            strokeWidth={1.7}
          />
          {activeFilterCount ? (
            <View style={[styles.filterCount, { backgroundColor: colors.accent }]}>
              <AppText style={{ color: '#1D211B', fontSize: 9, fontWeight: '700' }}>
                {activeFilterCount}
              </AppText>
            </View>
          ) : null}
        </Pressable>
      </View>

      {searchOpen ? (
        <View style={{ paddingHorizontal: spacing.lg, marginBottom: spacing.sm }}>
          <SearchBar
            value={search}
            onChangeText={setSearch}
            autoFocus
            placeholder="Search description, owner, category"
          />
        </View>
      ) : null}

      <View style={{ paddingHorizontal: spacing.lg, marginBottom: spacing.sm }}>
        <SegmentedControl
          options={ownerOptions}
          value={ownerId}
          onChange={setOwnerId}
        />
      </View>

      {activeFilterCount > 0 || categoryId !== 'all' ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.activeFilters}
        >
          {datePreset !== 'all' ? (
            <Pressable
              onPress={() => setDatePreset('all')}
              style={[styles.activeChip, { backgroundColor: colors.primarySoft }]}
            >
              <AppText variant="caption" color={colors.primary}>
                {DATE_PRESETS.find((preset) => preset.value === datePreset)?.label}
              </AppText>
              <RotateCcw size={11} color={colors.primary} />
            </Pressable>
          ) : null}
          {type !== 'all' ? (
            <Pressable
              onPress={() => setType('all')}
              style={[styles.activeChip, { backgroundColor: colors.primarySoft }]}
            >
              <AppText variant="caption" color={colors.primary}>
                {type === 'income' ? 'Income' : 'Expense'}
              </AppText>
              <RotateCcw size={11} color={colors.primary} />
            </Pressable>
          ) : null}
          {selectedCategory ? (
            <Pressable
              onPress={() => setCategoryId('all')}
              style={[styles.activeChip, { backgroundColor: colors.primarySoft }]}
            >
              <AppText variant="caption" color={colors.primary}>
                {selectedCategory.name}
              </AppText>
              <RotateCcw size={11} color={colors.primary} />
            </Pressable>
          ) : null}
        </ScrollView>
      ) : null}

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 120, paddingTop: spacing.xs }}
        refreshControl={
          <RefreshControl
            refreshing={query.isRefetching}
            onRefresh={() => void query.refetch()}
            tintColor={colors.primary}
          />
        }
      >
        {query.isLoading && !query.data ? (
          <LoadingView label="Loading transactions" />
        ) : query.error ? (
          <ErrorState
            message="Your transactions could not be loaded."
            onRetry={() => void query.refetch()}
          />
        ) : groups.length === 0 ? (
          <EmptyState
            icon={<ReceiptText size={24} color={colors.primary} strokeWidth={1.5} />}
            title={search || activeFilterCount ? 'Nothing matches' : 'No transactions yet'}
            message={
              search || activeFilterCount
                ? 'Try a different search or clear the filters to see the full ledger.'
                : 'Add your first income or expense. Every entry stays owned by you but visible to your shared space.'
            }
            actionLabel={search || activeFilterCount ? 'Clear filters' : 'Add transaction'}
            onAction={() => {
              if (search || activeFilterCount) {
                setSearch('');
                setType('all');
                setCategoryId('all');
                setDatePreset('all');
              } else {
                router.push('/transaction/new');
              }
            }}
          />
        ) : (
          groups.map(([date, items]) => {
            const net = items.reduce(
              (sum, item) => sum + (item.type === 'income' ? item.amount : -item.amount),
              0,
            );
            return (
              <View key={date} style={{ marginBottom: spacing.md }}>
                <View style={styles.dateHeader}>
                  <AppText variant="label" color={colors.muted} style={{ fontSize: 11.5 }}>
                    {formatDayLabel(date)}
                  </AppText>
                  <AppText variant="caption" color={colors.faint} style={{ fontSize: 10 }}>
                    {formatDateShort(date)}
                  </AppText>
                  <View style={{ flex: 1 }} />
                  <AppText
                    variant="caption"
                    color={net >= 0 ? colors.success : colors.inkSoft}
                    style={{ fontSize: 10.5 }}
                  >
                    {net >= 0 ? '+' : '-'} {formatRupiah(Math.abs(net))}
                  </AppText>
                </View>
                <View
                  style={[
                    styles.groupCard,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  {items.map((transaction, index) => (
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
                      {index < items.length - 1 ? (
                        <View
                          style={{
                            height: StyleSheet.hairlineWidth,
                            backgroundColor: colors.border,
                            marginLeft: spacing.lg + 51,
                          }}
                        />
                      ) : null}
                    </View>
                  ))}
                </View>
              </View>
            );
          })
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

      <BottomSheet
        visible={filterOpen}
        onClose={() => setFilterOpen(false)}
        title="Filter transactions"
        subtitle="Narrow the shared ledger without changing any data."
        scrollable
      >
        <AppText variant="label" color={colors.muted} style={styles.filterLabel}>
          Type
        </AppText>
        <SegmentedControl
          options={[
            { value: 'all', label: 'All' },
            { value: 'income', label: 'Income' },
            { value: 'expense', label: 'Expense' },
          ]}
          value={draftType}
          onChange={setDraftType}
        />

        <AppText variant="label" color={colors.muted} style={styles.filterLabel}>
          Date range
        </AppText>
        <View style={styles.chipWrap}>
          {DATE_PRESETS.map((preset) => (
            <Chip
              key={preset.value}
              label={preset.label}
              selected={draftDate === preset.value}
              onPress={() => setDraftDate(preset.value)}
            />
          ))}
        </View>

        <AppText variant="label" color={colors.muted} style={styles.filterLabel}>
          Category
        </AppText>
        <View style={styles.chipWrap}>
          <Chip
            label="All categories"
            selected={draftCategory === 'all'}
            onPress={() => setDraftCategory('all')}
          />
          {(categories ?? []).map((category) => (
            <Chip
              key={category.id}
              label={category.name}
              selected={draftCategory === category.id}
              onPress={() => setDraftCategory(category.id)}
            />
          ))}
        </View>

        <View style={styles.sheetActions}>
          <Button
            label="Reset"
            variant="secondary"
            onPress={resetFilters}
            fullWidth={false}
            style={{ flex: 1 }}
            icon={<RotateCcw size={15} color={colors.ink} strokeWidth={1.7} />}
          />
          <Button
            label="Apply filters"
            onPress={applyFilters}
            fullWidth={false}
            style={{ flex: 1.5 }}
            icon={<Check size={16} color={colors.onPrimary} strokeWidth={1.8} />}
          />
        </View>
      </BottomSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  filterButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterCount: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 15,
    height: 15,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeFilters: {
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
  activeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  dateHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: spacing.lg,
    marginBottom: 6,
  },
  groupCard: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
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
  filterLabel: {
    marginTop: spacing.md,
    marginBottom: 8,
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  sheetActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },
});
