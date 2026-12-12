import { Redirect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';

import { BootScreen } from '@/components/ui/BootScreen';
import { Screen } from '@/components/ui/Screen';
import { TransactionForm } from '@/components/transactions/TransactionForm';
import { useAuth } from '@/contexts/AuthProvider';
import { useTheme } from '@/theme';

export default function NewTransactionScreen() {
  const router = useRouter();
  const { status, membership, user } = useAuth();
  const { scheme } = useTheme();

  if (status === 'loading') return <BootScreen />;
  if (status === 'needsSpace') return <Redirect href="/join" />;
  if (status === 'signedOut' || !user) return <Redirect href="/(auth)/welcome" />;
  if (!membership) return <BootScreen />;

  const close = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(app)/(tabs)');
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <TransactionForm
        title="Add Transaction"
        mode="create"
        spaceId={membership.space.id}
        onClose={close}
        onSaved={close}
      />
    </Screen>
  );
}
