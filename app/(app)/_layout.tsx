import { Redirect, Stack } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { BootScreen } from '@/components/ui/BootScreen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/States';
import { useAuth } from '@/contexts/AuthProvider';
import { useRealtimeSpace } from '@/hooks/useRealtimeSpace';
import { spacing, useTheme } from '@/theme';

export default function AppLayout() {
  const { status, membership, error, refreshIdentity, signOut } = useAuth();
  const { colors } = useTheme();
  useRealtimeSpace(membership?.space.id);

  if (status === 'loading') return <BootScreen />;
  if (status === 'unconfigured') return <Redirect href="/setup" />;
  if (status === 'signedOut') return <Redirect href="/(auth)/welcome" />;
  if (status === 'needsSpace') return <Redirect href="/join" />;
  if (status === 'error') {
    return (
      <View style={[styles.errorRoot, { backgroundColor: colors.background }]}>
        <ErrorState
          message={error ?? 'We could not load your shared space.'}
          onRetry={() => void refreshIdentity()}
        />
        <Button
          label="Sign out"
          variant="ghost"
          onPress={() => void signOut()}
          style={{ alignSelf: 'center', paddingHorizontal: spacing.xl }}
        />
        <AppText variant="caption" color={colors.muted} align="center">
          If this continues, check your connection and Supabase configuration.
        </AppText>
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
      <Stack.Screen name="transaction/[id]" options={{ animation: 'slide_from_right' }} />
      <Stack.Screen
        name="transaction/edit/[id]"
        options={{ animation: 'slide_from_right' }}
      />
      <Stack.Screen name="space/index" options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="settings/profile" options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="settings/account" options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="settings/appearance" options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="settings/security" options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="settings/help" options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="settings/about" options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="person/[id]" options={{ animation: 'slide_from_right' }} />
    </Stack>
  );
}

const styles = StyleSheet.create({
  errorRoot: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    gap: spacing.sm,
  },
});
