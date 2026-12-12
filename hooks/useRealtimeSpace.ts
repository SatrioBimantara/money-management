import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { useAuth } from '@/contexts/AuthProvider';
import { supabase } from '@/lib/supabase';

import { queryKeys } from './useData';

/**
 * Live updates for the shared space. RLS still applies to every change event;
 * the client only receives rows the signed-in user is allowed to read.
 */
export function useRealtimeSpace(spaceId: string | undefined) {
  const queryClient = useQueryClient();
  const { refreshIdentity } = useAuth();

  useEffect(() => {
    if (!spaceId) return;
    const channel = supabase
      .channel(`space-${spaceId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'transactions',
          filter: `space_id=eq.${spaceId}`,
        },
        () => {
          void queryClient.invalidateQueries({ queryKey: queryKeys.transactions });
        },
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'shared_members',
          filter: `space_id=eq.${spaceId}`,
        },
        () => {
          void queryClient.invalidateQueries({ queryKey: queryKeys.members(spaceId) });
          void refreshIdentity({ silent: true });
        },
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'categories',
          filter: `space_id=eq.${spaceId}`,
        },
        () => {
          void queryClient.invalidateQueries({ queryKey: queryKeys.categories(spaceId) });
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [queryClient, refreshIdentity, spaceId]);
}
