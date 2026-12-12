import { supabase } from '@/lib/supabase';
import type {
  Transaction,
  TransactionFilters,
  TransactionInput,
} from '@/types/database';

import { mapTransaction } from './mappers';

const TRANSACTION_SELECT =
  'id,space_id,user_id,description,amount,type,category_id,date,notes,created_at,updated_at,category:categories!transactions_category_id_fkey(id,name,icon,color),profile:profiles!transactions_user_id_fkey(id,display_name)';

function applySearch(items: Transaction[], search?: string): Transaction[] {
  const term = search?.trim().toLowerCase();
  if (!term) return items;
  return items.filter(
    (item) =>
      item.description.toLowerCase().includes(term) ||
      (item.notes ?? '').toLowerCase().includes(term) ||
      item.categoryName.toLowerCase().includes(term) ||
      item.ownerName.toLowerCase().includes(term),
  );
}

export async function fetchTransactions(
  spaceId: string,
  filters: TransactionFilters = {},
): Promise<Transaction[]> {
  let query = supabase
    .from('transactions')
    .select(TRANSACTION_SELECT)
    .eq('space_id', spaceId)
    .order('date', { ascending: false })
    .order('created_at', { ascending: false });

  if (filters.fromDate) query = query.gte('date', filters.fromDate);
  if (filters.toDate) query = query.lte('date', filters.toDate);
  if (filters.ownerId) query = query.eq('user_id', filters.ownerId);
  if (filters.type) query = query.eq('type', filters.type);
  if (filters.categoryId) query = query.eq('category_id', filters.categoryId);
  if (filters.limit) query = query.limit(filters.limit);

  const { data, error } = await query;
  if (error) throw error;

  const mapped = (data ?? []).map((row) => mapTransaction(row as never));
  return applySearch(mapped, filters.search);
}

export async function fetchTransactionById(id: string): Promise<Transaction | null> {
  const { data, error } = await supabase
    .from('transactions')
    .select(TRANSACTION_SELECT)
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data ? mapTransaction(data as never) : null;
}

export async function createTransaction(
  spaceId: string,
  input: TransactionInput,
): Promise<Transaction> {
  const { data, error } = await supabase
    .from('transactions')
    .insert({
      space_id: spaceId,
      description: input.description.trim(),
      amount: input.amount,
      type: input.type,
      category_id: input.categoryId,
      date: input.date,
      notes: input.notes?.trim() ? input.notes.trim() : null,
    })
    .select(TRANSACTION_SELECT)
    .single();
  if (error) throw error;
  return mapTransaction(data as never);
}

export async function updateTransaction(
  id: string,
  userId: string,
  input: TransactionInput,
): Promise<Transaction> {
  const { data, error } = await supabase
    .from('transactions')
    .update({
      description: input.description.trim(),
      amount: input.amount,
      type: input.type,
      category_id: input.categoryId,
      date: input.date,
      notes: input.notes?.trim() ? input.notes.trim() : null,
    })
    .eq('id', id)
    .eq('user_id', userId)
    .select(TRANSACTION_SELECT)
    .single();
  if (error) throw error;
  return mapTransaction(data as never);
}

export async function deleteTransaction(id: string, userId: string): Promise<void> {
  const { error, count } = await supabase
    .from('transactions')
    .delete({ count: 'exact' })
    .eq('id', id)
    .eq('user_id', userId);
  if (error) throw error;
  if (count === 0) {
    throw new Error('Transaction not found or you do not own it.');
  }
}
