import { ArrowDownRight, ArrowUpRight } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { formatDayLabel, todayISO } from '@/lib/date';
import { formatPercent, formatRupiah, formatSignedAmount } from '@/lib/format';
import { spacing, useTheme } from '@/theme';
import type { Transaction } from '@/types/database';

export function TransactionRow({
  transaction,
  onPress,
  showOwner = true,
}: {
  transaction: Transaction;
  onPress: () => void;
  showOwner?: boolean;
}) {
  const { colors } = useTheme();
  const isIncome = transaction.type === 'income';
  const dateLabel =
    transaction.date === todayISO() ? 'Today' : formatDayLabel(transaction.date);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${transaction.description}, ${isIncome ? 'income' : 'expense'} ${formatSignedAmount(transaction.amount, transaction.type)}, ${transaction.ownerName}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { opacity: pressed ? 0.65 : 1 },
      ]}
    >
      <Avatar name={transaction.ownerName} seed={transaction.userId} size={40} />
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="bodyMedium" numberOfLines={1} style={{ fontSize: 14 }}>
          {transaction.description}
        </AppText>
        <View style={styles.metaRow}>
          <CategoryIcon
            name={transaction.categoryIcon}
            color={transaction.categoryColor}
            size={9}
            containerSize={13}
          />
          <AppText variant="caption" color={colors.muted} numberOfLines={1} style={{ flexShrink: 1 }}>
            {showOwner
              ? `${transaction.ownerName} · ${transaction.categoryName}`
              : transaction.categoryName}
          </AppText>
          <View style={[styles.dot, { backgroundColor: colors.faint }]} />
          <AppText variant="caption" color={colors.muted}>
            {dateLabel}
          </AppText>
        </View>
      </View>
      <AppText
        variant="amount"
        color={isIncome ? colors.success : colors.ink}
        style={{ fontSize: 13.5 }}
      >
        {formatSignedAmount(transaction.amount, transaction.type)}
      </AppText>
    </Pressable>
  );
}

export function PersonFinanceCard({
  name,
  label,
  balance,
  change,
  onPress,
  accent,
}: {
  name: string;
  label: string;
  balance: number;
  change: number | null;
  onPress: () => void;
  accent?: string;
}) {
  const { colors } = useTheme();
  const positive = (change ?? 0) >= 0;
  const DeltaIcon = positive ? ArrowUpRight : ArrowDownRight;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}, balance ${balance}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.personCard,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          opacity: pressed ? 0.75 : 1,
        },
      ]}
    >
      <View style={styles.personTop}>
        <Avatar name={name} seed={name} size={26} />
        <AppText variant="caption" color={colors.muted} numberOfLines={1} style={{ flex: 1 }}>
          {label}
        </AppText>
      </View>
      <AppText
        variant="amount"
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.75}
        style={{ fontSize: 17, letterSpacing: -0.4 }}
      >
        {formatRupiah(balance)}
      </AppText>
      <View style={styles.deltaRow}>
        <DeltaIcon
          size={11}
          color={positive ? (accent ?? colors.success) : colors.danger}
          strokeWidth={2}
        />
        <AppText
          variant="caption"
          color={positive ? (accent ?? colors.success) : colors.danger}
          style={{ fontSize: 10.5 }}
        >
          {change === null ? 'New this month' : `${formatPercent(change)} vs last month`}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 11,
    paddingHorizontal: spacing.lg,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dot: {
    width: 2.5,
    height: 2.5,
    borderRadius: 2,
    marginHorizontal: 1,
  },
  personCard: {
    flex: 1,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 13,
    gap: 8,
  },
  personTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  deltaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
});
