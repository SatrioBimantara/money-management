import 'react-native-url-polyfill/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const configuredUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? '';
const configuredKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? '';

const looksLikePlaceholder = (value: string): boolean =>
  !value ||
  value.includes('YOUR_') ||
  value.includes('placeholder') ||
  value.includes('example.supabase.co');

export const isSupabaseConfigured =
  !looksLikePlaceholder(configuredUrl) &&
  !looksLikePlaceholder(configuredKey) &&
  /^https?:\/\//.test(configuredUrl);

// A syntactically valid placeholder keeps imports safe when the project has not
// been configured yet. The UI blocks all data access in that state.
const url = isSupabaseConfigured ? configuredUrl : 'https://placeholder.supabase.co';
const anonKey = isSupabaseConfigured ? configuredKey : 'placeholder-anon-key';

export const supabase = createClient(url, anonKey, {
  auth: {
    storage: AsyncStorage,
    storageKey: 'fintrack.auth',
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    flowType: 'pkce',
  },
  global: {
    headers: {
      'X-Client-Info': 'fintrack-mobile',
    },
  },
});
