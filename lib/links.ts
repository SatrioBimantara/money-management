import * as Linking from 'expo-linking';

export function buildInviteLink(token: string): string {
  return Linking.createURL(`invite/${token}`);
}

export function buildAuthCallbackUrl(flow: 'recovery' | 'confirm'): string {
  return Linking.createURL('auth-callback', {
    queryParams: { flow },
  });
}
