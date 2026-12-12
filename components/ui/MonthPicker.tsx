import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { parseISODate, toISODate } from '@/lib/date';
import { fonts, radius, spacing, useTheme } from '@/theme';

import { BottomSheet } from './BottomSheet';
import { AppText } from './AppText';
import { IconButton } from './Button';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

interface MonthPickerProps {
  visible: boolean;
  selectedDate: string;
  onSelect: (date: string) => void;
  onClose: () => void;
  title?: string;
}

export function MonthPicker({
  visible,
  selectedDate,
  onSelect,
  onClose,
  title = 'Choose a month',
}: MonthPickerProps) {
  const { colors } = useTheme();
  const selected = parseISODate(selectedDate) ?? new Date();
  const [year, setYear] = useState(selected.getFullYear());

  useEffect(() => {
    if (visible) setYear((parseISODate(selectedDate) ?? new Date()).getFullYear());
  }, [visible, selectedDate]);

  const chooseMonth = (monthIndex: number) => {
    const lastDay = new Date(year, monthIndex + 1, 0).getDate();
    const day = Math.min(selected.getDate(), lastDay);
    onSelect(toISODate(new Date(year, monthIndex, day, 12)));
    onClose();
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} title={title}>
      <View style={styles.yearRow}>
        <IconButton
          accessibilityLabel="Previous year"
          onPress={() => setYear((current) => current - 1)}
          icon={<ChevronLeft size={18} color={colors.ink} strokeWidth={1.7} />}
          variant="plain"
          size={36}
        />
        <AppText variant="h3">{year}</AppText>
        <IconButton
          accessibilityLabel="Next year"
          onPress={() => setYear((current) => current + 1)}
          icon={<ChevronRight size={18} color={colors.ink} strokeWidth={1.7} />}
          variant="plain"
          size={36}
        />
      </View>
      <View style={styles.grid}>
        {MONTHS.map((month, index) => {
          const isSelected =
            selected.getFullYear() === year && selected.getMonth() === index;
          return (
            <Pressable
              key={month}
              accessibilityRole="button"
              accessibilityLabel={`${month} ${year}`}
              accessibilityState={{ selected: isSelected }}
              onPress={() => chooseMonth(index)}
              style={({ pressed }) => [
                styles.month,
                {
                  backgroundColor: isSelected ? colors.primary : colors.surface,
                  borderColor: isSelected ? colors.primary : colors.border,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <AppText
                variant="label"
                style={{
                  color: isSelected ? colors.onPrimary : colors.inkSoft,
                  fontFamily: isSelected ? fonts.sansSemiBold : fonts.sansMedium,
                }}
              >
                {month.slice(0, 3)}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  yearRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  month: {
    width: '31.5%',
    height: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
