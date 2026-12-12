import type {
  Category,
  CategoryRow,
  Invitation,
  MemberWithProfile,
  Profile,
  SharedMember,
  SharedSpace,
  Transaction,
  TransactionRow,
} from '@/types/database';

type MaybeArray<T> = T | T[] | null;

function one<T>(value: MaybeArray<T>): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

export function mapProfile(row: Profile): Profile {
  return {
    id: row.id,
    display_name: row.display_name,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export function mapSpace(row: SharedSpace): SharedSpace {
  return {
    id: row.id,
    name: row.name,
    created_by: row.created_by,
    created_at: row.created_at,
  };
}

export function mapMember(
  row: SharedMember & { profile?: MaybeArray<Profile> },
): MemberWithProfile {
  const profile = one(row.profile);
  return {
    id: row.id,
    space_id: row.space_id,
    user_id: row.user_id,
    role: row.role,
    joined_at: row.joined_at,
    profile: profile
      ? mapProfile(profile)
      : {
          id: row.user_id,
          display_name: 'Member',
          created_at: row.joined_at,
          updated_at: row.joined_at,
        },
  };
}

export function mapCategory(row: CategoryRow): Category {
  return {
    id: row.id,
    spaceId: row.space_id,
    name: row.name,
    type: row.type,
    icon: row.icon || 'circle-ellipsis',
    color: row.color || '#8B8F7F',
    createdAt: row.created_at,
  };
}

export function mapTransaction(row: TransactionRow): Transaction {
  const category = one(row.category as MaybeArray<TransactionRow['category']>);
  const profile = one(row.profile as MaybeArray<TransactionRow['profile']>);
  const amount = Number(row.amount);
  return {
    id: row.id,
    spaceId: row.space_id,
    userId: row.user_id,
    description: row.description,
    amount: Number.isFinite(amount) ? amount : 0,
    type: row.type,
    categoryId: row.category_id,
    categoryName: category?.name ?? 'Uncategorized',
    categoryIcon: category?.icon || 'circle-ellipsis',
    categoryColor: category?.color || '#8B8F7F',
    date: row.date,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    ownerName: profile?.display_name ?? 'Member',
  };
}

export function mapInvitation(row: Invitation): Invitation {
  return { ...row };
}
