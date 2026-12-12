-- Fintrack initial schema
-- Run with the Supabase CLI or paste into the Supabase SQL editor.
--
-- Money is stored as numeric IDR (no floating point). All tables use UUID
-- identifiers, timestamps, explicit foreign keys, and check constraints.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_display_name_length
    check (char_length(btrim(display_name)) between 1 and 60)
);

create table if not exists public.shared_spaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_by uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint shared_spaces_name_length
    check (char_length(btrim(name)) between 2 and 60)
);

create table if not exists public.shared_members (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.shared_spaces (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'member',
  joined_at timestamptz not null default now(),
  constraint shared_members_role_check check (role in ('owner', 'member')),
  constraint shared_members_space_user_key unique (space_id, user_id),
  -- One shared space per account in this release.
  constraint shared_members_user_key unique (user_id)
);

-- A space has exactly one owner.
create unique index if not exists shared_members_one_owner_idx
  on public.shared_members (space_id)
  where role = 'owner';

create table if not exists public.invitations (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.shared_spaces (id) on delete cascade,
  invited_email text not null,
  invited_by uuid not null references auth.users (id) on delete cascade,
  token_hash text not null,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  accepted_by uuid references auth.users (id) on delete set null,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  constraint invitations_token_hash_key unique (token_hash),
  constraint invitations_token_hash_format check (token_hash ~ '^[a-f0-9]{64}$'),
  constraint invitations_email_format check (
    invited_email = lower(btrim(invited_email))
    and invited_email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'
  ),
  constraint invitations_expiry_after_creation check (expires_at > created_at),
  constraint invitations_acceptance_pair check (
    (accepted_at is null and accepted_by is null)
    or (accepted_at is not null and accepted_by is not null)
  ),
  constraint invitations_not_accepted_and_revoked check (
    accepted_at is null or revoked_at is null
  )
);

-- Only one live invitation per email address inside a space.
create unique index if not exists invitations_one_pending_per_email_idx
  on public.invitations (space_id, invited_email)
  where accepted_at is null and revoked_at is null;

create index if not exists invitations_space_created_idx
  on public.invitations (space_id, created_at desc);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.shared_spaces (id) on delete cascade,
  name text not null,
  type text not null,
  icon text not null default 'circle-ellipsis',
  color text not null default '#8B8F7F',
  created_at timestamptz not null default now(),
  constraint categories_name_length
    check (char_length(btrim(name)) between 2 and 40),
  constraint categories_type_check check (type in ('income', 'expense')),
  constraint categories_color_check check (color ~ '^#[0-9A-Fa-f]{6}$'),
  constraint categories_id_space_key unique (id, space_id)
);

create unique index if not exists categories_space_type_name_idx
  on public.categories (space_id, type, lower(btrim(name)));

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.shared_spaces (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  description text not null,
  amount numeric(14, 2) not null,
  type text not null,
  category_id uuid not null references public.categories (id) on delete restrict,
  date date not null default current_date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint transactions_description_length
    check (char_length(btrim(description)) between 2 and 120),
  constraint transactions_amount_positive check (amount > 0),
  constraint transactions_amount_whole check (amount = round(amount)),
  constraint transactions_amount_max check (amount <= 999999999999),
  constraint transactions_type_check check (type in ('income', 'expense')),
  constraint transactions_notes_length check (
    notes is null or char_length(btrim(notes)) <= 500
  )
);

create index if not exists transactions_space_date_idx
  on public.transactions (space_id, date desc, created_at desc);

create index if not exists transactions_owner_date_idx
  on public.transactions (user_id, date desc);

create index if not exists transactions_category_idx
  on public.transactions (category_id);

create index if not exists transactions_space_owner_idx
  on public.transactions (space_id, user_id);
