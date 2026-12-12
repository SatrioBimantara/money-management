import { useMutation, useQueryClient } from '@tanstack/react-query';

import { createCategory } from '@/services/categories';
import {
  acceptInvitation,
  createInvitation,
  createSharedSpace,
  removeMember,
  renameSharedSpace,
  revokeInvitation,
} from '@/services/spaces';
import {
  createTransaction,
  deleteTransaction,
  updateTransaction,
} from '@/services/transactions';
import type { TransactionInput } from '@/types/database';

import { queryKeys } from './useData';

export function useCreateTransaction(spaceId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: TransactionInput) => createTransaction(spaceId, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.transactions });
    },
  });
}

export function useUpdateTransaction(userId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: TransactionInput }) =>
      updateTransaction(id, userId, input),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.transaction(updated.id), updated);
      void queryClient.invalidateQueries({ queryKey: queryKeys.transactions });
    },
  });
}

export function useDeleteTransaction(userId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteTransaction(id, userId),
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: queryKeys.transaction(id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.transactions });
    },
  });
}

export function useCreateCategory(spaceId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      name: string;
      type: 'income' | 'expense';
      icon: string;
      color: string;
    }) => createCategory({ spaceId, ...input }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.categories(spaceId) });
    },
  });
}

export function useCreateSharedSpace() {
  return useMutation({
    mutationFn: (name: string) => createSharedSpace(name),
  });
}

export function useCreateInvitation(spaceId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { email: string; expiresInHours?: number }) =>
      createInvitation(spaceId, input.email, input.expiresInHours),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.invitations(spaceId) });
    },
  });
}

export function useRevokeInvitation(spaceId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (invitationId: string) => revokeInvitation(invitationId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.invitations(spaceId) });
    },
  });
}

export function useAcceptInvitation() {
  return useMutation({
    mutationFn: (token: string) => acceptInvitation(token),
  });
}

export function useRenameSharedSpace(spaceId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => renameSharedSpace(spaceId, name),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.members(spaceId) });
    },
  });
}

export function useRemoveMember(spaceId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => removeMember(spaceId, userId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.members(spaceId) });
    },
  });
}
