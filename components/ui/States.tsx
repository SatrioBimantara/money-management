import React from 'react';
import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { radius, spacing, useTheme } from '@/theme';

import { AppText } from './AppText';
import { Button } from './Button';

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}

export function EmptyState({
  icon,
  title,
  message,
  actionLabel,
  onAction,
  style,
}: EmptyStateProps) {
  const { colors } = useTheme();
  return (
    <View style={[styles.container, style]}>
      {icon ? (
        <View style={[styles.iconWrap, { backgroundColor: colors.surfaceMuted }]}>
          {icon}
        </View>
      ) : null}
      <AppText variant="h3" align="center" style={{ marginTop: spacing.md }}>
        {title}
      </AppText>
      <AppText
        variant="body"
        align="center"
        color={colors.muted}
        style={{ marginTop: 6, maxWidth: 280 }}
      >
        {message}
      </AppText>
      {actionLabel && onAction ? (
        <Button
          label={actionLabel}
          onPress={onAction}
          size="sm"
          fullWidth={false}
          style={{ marginTop: spacing.md, paddingHorizontal: 20 }}
        />
      ) : null}
    </View>
  );
}

interface ErrorStateProps {
  message?: string;
  onRetry?: () => void;
  style?: StyleProp<ViewStyle>;
}

export function ErrorState({ message, onRetry, style }: ErrorStateProps) {
  const { colors } = useTheme();
  return (
    <View style={[styles.container, style]}>
      <AppText variant="h3" align="center">
        Something went wrong
      </AppText>
      <AppText
        variant="body"
        align="center"
        color={colors.muted}
        style={{ marginTop: 6, maxWidth: 290 }}
      >
        {message ?? 'We could not load this right now. Please try again.'}
      </AppText>
      {onRetry ? (
        <Button
          label="Try again"
          onPress={onRetry}
          size="sm"
          variant="secondary"
          fullWidth={false}
          style={{ marginTop: spacing.md, paddingHorizontal: 22 }}
        />
      ) : null}
    </View>
  );
}

export function LoadingView({ label }: { label?: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.loading}>
      <ActivityIndicator size="small" color={colors.primary} />
      {label ? (
        <AppText variant="caption" color={colors.muted} style={{ marginTop: 10 }}>
          {label}
        </AppText>
      ) : null}
    </View>
  );
}

export function ProgressBar({
  progress,
  color,
  trackColor,
  height = 5,
}: {
  progress: number;
  color?: string;
  trackColor?: string;
  height?: number;
}) {
  const { colors } = useTheme();
  const safe = Math.max(0, Math.min(progress, 100));
  return (
    <View
      style={[
        styles.progressTrack,
        {
          height,
          backgroundColor: trackColor ?? colors.surfaceMuted,
          borderRadius: height,
        },
      ]}
    >
      <View
        style={{
          width: `${safe}%`,
          height,
          borderRadius: height,
          backgroundColor: color ?? colors.primary,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.lg,
  },
  iconWrap: {
    width: 54,
    height: 54,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loading: {
    paddingVertical: spacing.xxl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressTrack: {
    overflow: 'hidden',
    width: '100%',
  },
});
