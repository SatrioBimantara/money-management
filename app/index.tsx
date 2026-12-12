import { Redirect } from 'expo-router';
import React from 'react';

import { BootScreen } from '@/components/ui/BootScreen';
import { useAuth } from '@/contexts/AuthProvider';

export default function Index() {
  const { status } = useAuth();

  if (status === 'loading') {
    return <BootScreen />;
  }
  if (status === 'unconfigured') {
    return <Redirect href="/setup" />;
  }
  if (status === 'error') {
    return <Redirect href="/(auth)/welcome" />;
  }
  if (status === 'signedOut') {
    return <Redirect href="/(auth)/welcome" />;
  }
  if (status === 'needsSpace') {
    return <Redirect href="/join" />;
  }
  return <Redirect href="/(app)/(tabs)" />;
}
