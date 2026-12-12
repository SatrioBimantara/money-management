import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { BrandLockup } from '@/components/brand/Brand';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { LoadingView } from '@/components/ui/States';
import { useAuth } from '@/contexts/AuthProvider';
import { toUserMessage } from '@/lib/errors';
import { supabase } from '@/lib/supabase';
import { spacing, useTheme } from '@/theme';

export default function AuthCallbackScreen() {
  const router = useRouter();
  const { colors, scheme } = useTheme();
  const { refreshIdentity } = useAuth();
  const params = useLocalSearchParams<{
    code?: string;
    flow?: string;
    error?: string;
    error_description?: string;
  }>();
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const run = async () => {
      if (params.error || params.error_description) {
        setError(
          params.error_description ??
            'This link is no longer valid. Request a new link from the app.',
        );
        return;
      }
      if (!params.code) {
        setError('This link is incomplete. Request a new link from the app.');
        return;
      }
      try {
        const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(
          params.code,
        );
        if (exchangeError) throw exchangeError;
        await refreshIdentity();
        if (params.flow === 'recovery') {
          router.replace('/reset-password');
        } else {
          router.replace('/');
        }
      } catch (caught) {
        setError(toUserMessage(caught));
      }
    };

    void run();
  }, [params.code, params.error, params.error_description, params.flow, refreshIdentity, router]);

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <BrandLockup size="sm" centered />
      {error ? (
        <View style={styles.errorBox}>
          <AppText variant="h2" align="center" style={{ marginTop: spacing.xl }}>
            Link could not be opened
          </AppText>
          <AppText
            variant="body"
            align="center"
            color={colors.muted}
            style={{ marginTop: 8 }}
          >
            {error}
          </AppText>
          <Button
            label="Return to sign in"
            onPress={() => router.replace('/(auth)/login')}
            style={{ marginTop: spacing.xl, alignSelf: 'stretch' }}
          />
        </View>
      ) : (
        <LoadingView label="Securing your session" />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  errorBox: {
    width: '100%',
    maxWidth: 360,
  },
});
