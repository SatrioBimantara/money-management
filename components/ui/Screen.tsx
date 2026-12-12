import React from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { spacing, useTheme } from '@/theme';

interface ScreenProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  edges?: Array<'top' | 'bottom' | 'left' | 'right'>;
  backgroundColor?: string;
}

export function Screen({
  children,
  style,
  edges = ['top'],
  backgroundColor,
}: ScreenProps) {
  const { colors } = useTheme();
  return (
    <SafeAreaView
      edges={edges}
      style={[
        styles.flex,
        { backgroundColor: backgroundColor ?? colors.background },
        style,
      ]}
    >
      {children}
    </SafeAreaView>
  );
}

interface ScreenScrollProps extends ScreenProps {
  contentContainerStyle?: StyleProp<ViewStyle>;
  scrollProps?: Omit<ScrollViewProps, 'contentContainerStyle' | 'style'>;
  bottomInset?: boolean;
}

export function ScreenScroll({
  children,
  style,
  contentContainerStyle,
  edges = ['top'],
  backgroundColor,
  scrollProps,
  bottomInset = true,
}: ScreenScrollProps) {
  const { colors } = useTheme();
  return (
    <SafeAreaView
      edges={edges}
      style={[
        styles.flex,
        { backgroundColor: backgroundColor ?? colors.background },
        style,
      ]}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        {...scrollProps}
        contentContainerStyle={[
          { paddingBottom: bottomInset ? spacing.huge : 0 },
          contentContainerStyle,
        ]}
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function Divider({ inset = 0 }: { inset?: number }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        height: StyleSheet.hairlineWidth,
        backgroundColor: colors.border,
        marginLeft: inset,
      }}
    />
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
});
