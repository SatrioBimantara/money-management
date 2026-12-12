import DateTimePicker, {
  type DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import { CalendarDays } from 'lucide-react-native';
import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { formatDateShort, parseISODate, toISODate, todayISO } from '@/lib/date';
import { radius, spacing, useTheme } from '@/theme';

import { AppText } from './AppText';
import { Input } from './Input';

interface DateFieldProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  maximumDate?: Date;
  minimumDate?: Date;
}

export function DateField({
  label = 'Date',
  value,
  onChange,
  error,
  maximumDate,
  minimumDate,
}: DateFieldProps) {
  const { colors } = useTheme();
  const [show, setShow] = useState(false);
  const parsed = parseISODate(value) ?? new Date();

  if (Platform.OS === 'web') {
    return (
      <Input
        label={label}
        value={value}
        onChangeText={onChange}
        placeholder="YYYY-MM-DD"
        error={error}
        leftIcon={<CalendarDays size={17} color={colors.muted} strokeWidth={1.6} />}
      />
    );
  }

  const handleChange = (event: DateTimePickerEvent, next?: Date) => {
    if (Platform.OS === 'android') setShow(false);
    if (event.type === 'set' && next) {
      onChange(toISODate(next));
    }
  };

  return (
    <View>
      {label ? (
        <AppText
          variant="label"
          color={colors.muted}
          style={{ marginBottom: 7, fontSize: 12 }}
        >
          {label}
        </AppText>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${formatDateShort(value)}`}
        onPress={() => setShow(true)}
        style={({ pressed }) => [
          styles.field,
          {
            backgroundColor: colors.surface,
            borderColor: error ? colors.danger : colors.border,
            opacity: pressed ? 0.8 : 1,
          },
        ]}
      >
        <CalendarDays size={17} color={colors.muted} strokeWidth={1.6} />
        <AppText variant="bodyMedium" style={{ flex: 1 }}>
          {formatDateShort(value)}
        </AppText>
      </Pressable>
      {error ? (
        <AppText variant="caption" color={colors.danger} style={{ marginTop: 6 }}>
          {error}
        </AppText>
      ) : null}
      {show ? (
        <DateTimePicker
          value={parsed}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={handleChange}
          maximumDate={maximumDate ?? parseISODate(todayISO()) ?? new Date()}
          minimumDate={minimumDate}
        />
      ) : null}
      {Platform.OS === 'ios' && show ? (
        <Pressable onPress={() => setShow(false)} style={styles.done}>
          <AppText variant="label" color={colors.primary}>
            Done
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 50,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
  },
  done: {
    alignSelf: 'flex-end',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
});
