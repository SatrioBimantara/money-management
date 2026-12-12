import { LinearGradient } from 'expo-linear-gradient';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { Sparkline } from '@/components/charts/Charts';
import { AppText } from '@/components/ui/AppText';
import { formatPercent, formatRupiah } from '@/lib/format';
import { fonts, radius, spacing, useTheme } from '@/theme';
import type { DailyPoint } from '@/lib/finance';

export function BalanceCard({
  balance,
  change,
  points,
  monthLabel,
  income,
  expense,
}: {
  balance: number;
  change: number | null;
  points: DailyPoint[];
  monthLabel: string;
  income: number;
  expense: number;
}) {
  const { colors, scheme } = useTheme();
  const positive = (change ?? 0) >= 0;
  const Delta = positive ? ArrowUpRight : ArrowDownRight;

  return (
    <LinearGradient
      colors={scheme === 'dark' ? ['#233226', '#162019'] : ['#31513F', '#1E3629']}
      start={{ x: 0.1, y: 0 }}
      end={{ x: 0.9, y: 1 }}
      style={styles.card}
    >
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" viewBox="0 0 360 200">
        <Circle cx="345" cy="10" r="115" fill="#FFFFFF" opacity="0.035" />
        <Circle cx="320" cy="180" r="90" fill="#FFFFFF" opacity="0.03" />
        <Path
          d="M-20 158 C 70 118, 145 190, 230 146 S 350 100, 400 132"
          stroke="#A9B9A0"
          strokeWidth="1"
          opacity="0.22"
          fill="none"
        />
        <Path
          d="M-20 178 C 80 140, 160 205, 250 162 S 350 120, 400 148"
          stroke="#F6F2E8"
          strokeWidth="1"
          opacity="0.10"
          fill="none"
        />
      </Svg>

      <View style={styles.topRow}>
        <AppText
          variant="overline"
          style={{ color: 'rgba(247,244,234,0.68)', letterSpacing: 1.4 }}
        >
          Total Balance
        </AppText>
        <View style={styles.monthPill}>
          <View style={styles.monthDot} />
          <AppText
            variant="caption"
            style={{ color: 'rgba(247,244,234,0.85)', fontSize: 10.5 }}
          >
            {monthLabel}
          </AppText>
        </View>
      </View>

      <AppText
        style={styles.amount}
        color="#F8F5EC"
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.72}
      >
        {formatRupiah(balance)}
      </AppText>

      <View style={styles.changeRow}>
        <View style={styles.deltaPill}>
          <Delta size={12} color={positive ? '#D5E6CC' : '#F0C0B8'} strokeWidth={2} />
          <AppText
            variant="caption"
            style={{ color: positive ? '#D5E6CC' : '#F0C0B8', fontSize: 10.5 }}
          >
            {change === null ? 'No prior data' : formatPercent(change)}
          </AppText>
        </View>
        <AppText
          variant="caption"
          style={{ color: 'rgba(247,244,234,0.55)', fontSize: 10 }}
        >
          vs last month
        </AppText>
        <View style={{ flex: 1 }} />
        <View style={styles.miniTotals}>
          <View style={styles.miniItem}>
            <View style={[styles.miniDot, { backgroundColor: '#C7DBBE' }]} />
            <AppText variant="caption" style={{ color: 'rgba(247,244,234,0.72)', fontSize: 9.5 }}>
              {formatRupiah(income)}
            </AppText>
          </View>
          <View style={styles.miniItem}>
            <View style={[styles.miniDot, { backgroundColor: '#D8C398' }]} />
            <AppText variant="caption" style={{ color: 'rgba(247,244,234,0.72)', fontSize: 9.5 }}>
              {formatRupiah(expense)}
            </AppText>
          </View>
        </View>
      </View>

      <View style={styles.sparkWrap} pointerEvents="none">
        <Sparkline
          values={points.map((point) => point.value)}
          color="#C9DBBF"
          height={52}
          showDot={false}
        />
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg + 2,
    paddingTop: 18,
    paddingHorizontal: 18,
    paddingBottom: 14,
    minHeight: 176,
    overflow: 'hidden',
    justifyContent: 'flex-start',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  monthPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(247,244,234,0.12)',
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(247,244,234,0.16)',
  },
  monthDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#C9DBBF',
  },
  amount: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 32,
    lineHeight: 39,
    letterSpacing: -1.2,
    marginTop: 8,
    fontVariant: ['tabular-nums'],
  },
  changeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 8,
    zIndex: 2,
  },
  deltaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: 'rgba(247,244,234,0.10)',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 999,
  },
  miniTotals: {
    flexDirection: 'row',
    gap: 9,
    alignItems: 'center',
  },
  miniItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  miniDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  sparkWrap: {
    position: 'absolute',
    left: -4,
    right: -4,
    bottom: -6,
    opacity: 0.85,
  },
});
