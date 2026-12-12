import { supabase } from '@/lib/supabase';
import type { Category, TransactionType } from '@/types/database';

import { mapCategory } from './mappers';

export async function fetchCategories(spaceId: string): Promise<Category[]> {
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('space_id', spaceId)
    .order('type', { ascending: true })
    .order('name', { ascending: true });
  if (error) throw error;
  return (data ?? []).map((row) => mapCategory(row as never));
}

export async function createCategory(input: {
  spaceId: string;
  name: string;
  type: TransactionType;
  icon: string;
  color: string;
}): Promise<Category> {
  const { data, error } = await supabase
    .from('categories')
    .insert({
      space_id: input.spaceId,
      name: input.name.trim(),
      type: input.type,
      icon: input.icon,
      color: input.color,
    })
    .select('*')
    .single();
  if (error) throw error;
  return mapCategory(data as never);
}

export async function deleteCategory(id: string): Promise<void> {
  const { error } = await supabase.from('categories').delete().eq('id', id);
  if (error) throw error;
}
