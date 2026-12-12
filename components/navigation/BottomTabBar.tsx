import { ChartPie, Home, ReceiptText, Settings } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { useTheme } from '@/theme';

const ICONS = {
  index: Home,
  transactions: ReceiptText,
  reports: ChartPie,
  settings: Settings,
} as const;

const LABELS: Record<string, string> = {
  index: 'Home',
  transactions: 'Transactions',
  reports: 'Reports',
  settings: 'Settings',
};

interface TabBarProps {
  state: {
    index: number;
    routes: Array<{ key: string; name: string }>;
  };
  descriptors: Record<
    string,
    { options: { tabBarLabel?: string | ((props: never) => React.ReactNode) } }
  >;
  navigateToTab: (routeKey: string) => void;
  insets: { top: number; right: number; bottom: number; left: number };
}

export function BottomTabBar({
  state,
  descriptors,
  navigateToTab,
  insets,
}: TabBarProps) {
  const { colors, scheme } = useTheme();

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          paddingBottom: Math.max(insets.bottom, 8),
          shadowOpacity: scheme === 'light' ? 0.05 : 0,
        },
      ]}
    >
      {state.routes.map((route, index) => {
        const focused = state.index === index;
        const Icon = ICONS[route.name as keyof typeof ICONS] ?? Home;
        const optionLabel = descriptors[route.key]?.options.tabBarLabel;
        const label =
          typeof optionLabel === 'string'
            ? optionLabel
            : LABELS[route.name] ?? route.name;

        return (
          <Pressable
            key={route.key}
            accessibilityRole="button"
            accessibilityLabel={String(label)}
            accessibilityState={{ selected: focused }}
            onPress={() => navigateToTab(route.key)}
            style={styles.tab}
          >
            <View
              style={[
                styles.iconWrap,
                { backgroundColor: focused ? colors.primarySoft : 'transparent' },
              ]}
            >
              <Icon
                size={19}
                color={focused ? colors.primary : colors.tabInactive}
                strokeWidth={focused ? 1.9 : 1.6}
              />
            </View>
            <AppText
              variant="caption"
              style={{
                fontSize: 9.5,
                color: focused ? colors.primary : colors.tabInactive,
                fontWeight: focused ? '600' : '400',
              }}
            >
              {String(label)}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    paddingTop: 7,
    paddingHorizontal: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    shadowColor: '#1F2A1F',
    shadowOffset: { width: 0, height: -4 },
    shadowRadius: 16,
    elevation: 12,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    minHeight: 50,
  },
  iconWrap: {
    width: 38,
    height: 27,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
