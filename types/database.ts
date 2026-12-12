import type { ThemeMode } from '@/theme';

export type TransactionType = 'income' | 'expense';
export type MemberRole = 'owner' | 'member';

export interface Profile {
  id: string;
  display_name: string;
  created_at: string;
  updated_at: string;
}

export interface SharedSpace {
  id: string;
  name: string;
  created_by: string;
  created_at: string;
}

export interface SharedMember {
  id: string;
  space_id: string;
  user_id: string;
  role: MemberRole;
  joined_at: string;
}

export interface MemberWithProfile extends SharedMember {
  profile: Profile;
}

export interface Membership {
  member: SharedMember;
  space: SharedSpace;
}

export interface Invitation {
  id: string;
  space_id: string;
  invited_email: string;
  invited_by: string;
  token_hash: string;
  expires_at: string;
  accepted_at: string | null;
  revoked_at: string | null;
  created_at: string;
  accepted_by: string | null;
}

export interface CategoryRow {
  id: string;
  space_id: string;
  name: string;
  type: TransactionType;
  icon: string;
  color: string;
  created_at: string;
}

export interface TransactionRow {
  id: string;
  space_id: string;
  user_id: string;
  description: string;
  amount: string | number;
  type: TransactionType;
  category_id: string;
  date: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
  category: Pick<CategoryRow, 'id' | 'name' | 'icon' | 'color'> | null;
  profile: Pick<Profile, 'id' | 'display_name'> | null;
}

export interface Category {
  id: string;
  spaceId: string;
  name: string;
  type: TransactionType;
  icon: string;
  color: string;
  createdAt: string;
}

export interface Transaction {
  id: string;
  spaceId: string;
  userId: string;
  description: string;
  amount: number;
  type: TransactionType;
  categoryId: string;
  categoryName: string;
  categoryIcon: string;
  categoryColor: string;
  date: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  ownerName: string;
}

export interface TransactionInput {
  description: string;
  amount: number;
  type: TransactionType;
  categoryId: string;
  date: string;
  notes?: string | null;
}

export interface TransactionFilters {
  search?: string;
  ownerId?: string;
  categoryId?: string;
  type?: TransactionType;
  fromDate?: string;
  toDate?: string;
  limit?: number;
}

export interface NewInvitation {
  token: string;
  expiresAt: string;
}

export interface AppPreferences {
  themeMode: ThemeMode;
}
