import { Check, Monitor, Moon, Sun } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { ScreenHeader } from '@/components/ui/Headers';
import { ScreenScroll } from '@/components/ui/Screen';
import { useToast } from '@/components/ui/ToastProvider';
import { spacing, useTheme, type ThemeMode } from '@/theme';

const OPTIONS: Array<{
  value: ThemeMode;
  title: string;
  subtitle: string;
  icon: typeof Sun;
}> = [
  {
    value: 'light',
    title: 'Light',
    subtitle: 'Warm ivory and forest green',
    icon: Sun,
  },
  {
    value: 'dark',
    title: 'Dark',
    subtitle: 'Ink black with sage accents',
    icon: Moon,
  },
  {
    value: 'system',
    title: 'System',
    subtitle: 'Follow your device setting',
    icon: Monitor,
  },
];

export default function AppearanceScreen() {
  const { colors, mode, setMode } = useTheme();
  const { showToast } = useToast();

  return (
    <ScreenScroll contentContainerStyle={{ paddingHorizontal: spacing.lg }}>
      <ScreenHeader title="Appearance" subtitle="Choose how Fintrack feels" />
      <AppText variant="body" color={colors.muted} style={{ marginBottom: spacing.lg }}>
        Your choice is stored on this device. The shared ledger and every financial figure
        stay exactly the same across themes.
      </AppText>

      {OPTIONS.map((option) => {
        const selected = mode === option.value;
        const Icon = option.icon;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityLabel={`${option.title} theme`}
            accessibilityState={{ selected }}
            onPress={() => {
              setMode(option.value);
              showToast(`${option.title} theme selected`, 'info');
            }}
            style={({ pressed }) => [
              styles.row,
              {
                backgroundColor: colors.surface,
                borderColor: selected ? colors.primary : colors.border,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <View
              style={[
                styles.iconWrap,
                { backgroundColor: selected ? colors.primarySoft : colors.surfaceMuted },
              ]}
            >
              <Icon
                size={19}
                color={selected ? colors.primary : colors.inkSoft}
                strokeWidth={1.6}
              />
            </View>
            <View style={{ flex: 1 }}>
              <AppText variant="bodyMedium">{option.title}</AppText>
              <AppText variant="caption" color={colors.muted}>
                {option.subtitle}
              </AppText>
            </View>
            <View
              style={[
                styles.check,
                {
                  backgroundColor: selected ? colors.primary : 'transparent',
                  borderColor: selected ? colors.primary : colors.borderStrong,
                },
              ]}
            >
              {selected ? <Check size={13} color={colors.onPrimary} strokeWidth={2.4} /> : null}
            </View>
          </Pressable>
        );
      })}

      <View
        style={[
          styles.preview,
          { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
        ]}
      >
        <AppText variant="overline" color={colors.muted}>
          Live preview
        </AppText>
        <View style={styles.previewRow}>
          <View style={[styles.previewAmount, { backgroundColor: colors.surface }]}>
            <AppText variant="caption" color={colors.muted}>
              Total balance
            </AppText>
            <AppText variant="h3">Rp 12.850.000</AppText>
          </View>
          <View style={[styles.previewDot, { backgroundColor: colors.primary }]} />
        </View>
        <AppText variant="caption" color={colors.muted} style={{ marginTop: 8 }}>
          Fintrack uses Playfair Display for editorial headings and Inter for financial
          figures.
        </AppText>
      </View>
    </ScreenScroll>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
  },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  check: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  preview: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 18,
    padding: spacing.md,
    marginTop: spacing.lg,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 8,
  },
  previewAmount: {
    flex: 1,
    borderRadius: 13,
    padding: 12,
    gap: 2,
  },
  previewDot: {
    width: 46,
    height: 46,
    borderRadius: 23,
  },
});
