import { useQuery } from '@tanstack/react-query';

import { fetchCategories } from '@/services/categories';
import { fetchInvitations, fetchMembers } from '@/services/spaces';
import { fetchTransactionById, fetchTransactions } from '@/services/transactions';
import type { TransactionFilters } from '@/types/database';

export const queryKeys = {
  transactions: ['transactions'] as const,
  transactionList: (spaceId: string, filters: TransactionFilters) =>
    ['transactions', 'list', spaceId, filters] as const,
  transaction: (id: string) => ['transactions', 'detail', id] as const,
  categories: (spaceId: string) => ['categories', spaceId] as const,
  members: (spaceId: string) => ['members', spaceId] as const,
  invitations: (spaceId: string) => ['invitations', spaceId] as const,
};

export function useTransactions(
  spaceId: string | undefined,
  filters: TransactionFilters,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.transactionList(spaceId ?? 'none', filters),
    queryFn: () => fetchTransactions(spaceId as string, filters),
    enabled: Boolean(spaceId) && enabled,
  });
}

export function useTransaction(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.transaction(id ?? 'none'),
    queryFn: () => fetchTransactionById(id as string),
    enabled: Boolean(id),
  });
}

export function useCategories(spaceId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.categories(spaceId ?? 'none'),
    queryFn: () => fetchCategories(spaceId as string),
    enabled: Boolean(spaceId),
    staleTime: 60_000,
  });
}

export function useMembers(spaceId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.members(spaceId ?? 'none'),
    queryFn: () => fetchMembers(spaceId as string),
    enabled: Boolean(spaceId),
    staleTime: 30_000,
  });
}

export function useInvitations(spaceId: string | undefined, isOwner: boolean) {
  return useQuery({
    queryKey: queryKeys.invitations(spaceId ?? 'none'),
    queryFn: () => fetchInvitations(spaceId as string),
    enabled: Boolean(spaceId) && isOwner,
    staleTime: 15_000,
  });
}
