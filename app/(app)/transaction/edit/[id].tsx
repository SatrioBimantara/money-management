import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { ScreenHeader } from '@/components/ui/Headers';
import { Screen } from '@/components/ui/Screen';
import { ErrorState, LoadingView } from '@/components/ui/States';
import { TransactionForm } from '@/components/transactions/TransactionForm';
import { useAuth } from '@/contexts/AuthProvider';
import { useTransaction } from '@/hooks/useData';
import { toUserMessage } from '@/lib/errors';
import { spacing, useTheme } from '@/theme';

export default function EditTransactionScreen() {
  const router = useRouter();
  const { colors, scheme } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, membership } = useAuth();
  const query = useTransaction(id);

  const leave = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(app)/(tabs)/transactions');
  };

  if (query.isLoading) {
    return (
      <Screen edges={['top', 'bottom']}>
        <ScreenHeader title="Edit Transaction" />
        <LoadingView label="Opening transaction" />
      </Screen>
    );
  }

  if (query.error || !query.data) {
    return (
      <Screen edges={['top', 'bottom']}>
        <ScreenHeader title="Edit Transaction" />
        <ErrorState
          message={query.error ? toUserMessage(query.error) : 'Transaction not found.'}
          onRetry={() => void query.refetch()}
        />
      </Screen>
    );
  }

  if (query.data.userId !== user?.id || !membership) {
    return (
      <Screen edges={['top', 'bottom']}>
        <ScreenHeader title="Edit Transaction" />
        <View style={{ padding: spacing.xl }}>
          <AppText variant="h3">This entry belongs to {query.data.ownerName}.</AppText>
          <AppText variant="body" color={colors.muted} style={{ marginTop: 8 }}>
            Shared members can view it, but only its owner can edit or delete it.
          </AppText>
          <Button
            label="Go back"
            onPress={leave}
            style={{ marginTop: spacing.xl }}
            variant="secondary"
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <TransactionForm
        title="Edit Transaction"
        mode="edit"
        spaceId={membership.space.id}
        initial={query.data}
        onClose={leave}
        onSaved={leave}
      />
    </Screen>
  );
}
