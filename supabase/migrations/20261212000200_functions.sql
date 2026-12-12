-- Fintrack functions, triggers, secure RPCs, and grants.

-- ---------------------------------------------------------------------------
-- Timestamps and table guards
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace function public.guard_profile_update()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if new.id is distinct from old.id
     or new.created_at is distinct from old.created_at then
    raise exception 'Only the display name can be changed.'
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists profiles_guard_update on public.profiles;
create trigger profiles_guard_update
  before update on public.profiles
  for each row execute function public.guard_profile_update();

create or replace function public.guard_space_update()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if new.id is distinct from old.id
     or new.created_by is distinct from old.created_by
     or new.created_at is distinct from old.created_at then
    raise exception 'Only the shared space name can be changed.'
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists shared_spaces_guard_update on public.shared_spaces;
create trigger shared_spaces_guard_update
  before update on public.shared_spaces
  for each row execute function public.guard_space_update();

create or replace function public.enforce_member_limit()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_count integer;
begin
  -- Serialize membership inserts per space so two concurrent acceptances can
  -- never grow a space beyond two members.
  perform pg_advisory_xact_lock(hashtextextended(new.space_id::text, 0));

  select count(*) into v_count
  from public.shared_members
  where space_id = new.space_id;

  if v_count >= 2 then
    raise exception 'A shared space can have at most two members.'
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

drop trigger if exists shared_members_limit on public.shared_members;
create trigger shared_members_limit
  before insert on public.shared_members
  for each row execute function public.enforce_member_limit();

-- ---------------------------------------------------------------------------
-- Membership helpers used by RLS policies. SECURITY DEFINER avoids recursive
-- policy evaluation on shared_members.
-- ---------------------------------------------------------------------------

create or replace function public.is_space_member(p_space_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.shared_members member
    where member.space_id = p_space_id
      and member.user_id = (select auth.uid())
  );
$$;

create or replace function public.is_space_owner(p_space_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.shared_members member
    where member.space_id = p_space_id
      and member.user_id = (select auth.uid())
      and member.role = 'owner'
  );
$$;

create or replace function public.shares_space_with(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.shared_members mine
    join public.shared_members theirs on theirs.space_id = mine.space_id
    where mine.user_id = (select auth.uid())
      and theirs.user_id = p_user_id
  );
$$;

create or replace function public.can_view_profile(p_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select p_profile_id = (select auth.uid())
      or public.shares_space_with(p_profile_id);
$$;

-- ---------------------------------------------------------------------------
-- Transaction guard: ownership cannot be changed, category must belong to
-- the same space and match the transaction type, and the owner must be a
-- member of that space.
-- ---------------------------------------------------------------------------

create or replace function public.guard_transaction()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'INSERT' then
    if new.user_id is null then
      new.user_id := auth.uid();
    end if;

    if new.user_id is distinct from auth.uid() then
      raise exception 'Transactions can only be created in your own name.'
        using errcode = 'P0001';
    end if;
  else
    if new.space_id is distinct from old.space_id
       or new.user_id is distinct from old.user_id
       or new.created_at is distinct from old.created_at then
      raise exception 'Transaction ownership and space cannot be changed.'
        using errcode = 'P0001';
    end if;

    if new.user_id is distinct from auth.uid() then
      raise exception 'You can only edit your own transactions.'
        using errcode = 'P0001';
    end if;
  end if;

  if not exists (
    select 1
    from public.shared_members member
    where member.space_id = new.space_id
      and member.user_id = auth.uid()
  ) then
    raise exception 'You are not a member of this shared space.'
      using errcode = 'P0001';
  end if;

  if not exists (
    select 1
    from public.categories category
    where category.id = new.category_id
      and category.space_id = new.space_id
      and category.type = new.type
  ) then
    raise exception 'The category must belong to this space and match the transaction type.'
      using errcode = 'P0001';
  end if;

  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists transactions_guard on public.transactions;
create trigger transactions_guard
  before insert or update on public.transactions
  for each row execute function public.guard_transaction();

-- ---------------------------------------------------------------------------
-- Default categories seeded when a shared space is created.
-- ---------------------------------------------------------------------------

create or replace function public.seed_default_categories(p_space_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.categories (space_id, name, type, icon, color)
  values
    (p_space_id, 'Salary', 'income', 'wallet', '#2C4A3A'),
    (p_space_id, 'Freelance', 'income', 'briefcase', '#5B6F5A'),
    (p_space_id, 'Investment', 'income', 'trending-up', '#7C6A4A'),
    (p_space_id, 'Gift', 'income', 'gift', '#A9B9A0'),
    (p_space_id, 'Other Income', 'income', 'plus-circle', '#8A5F52'),
    (p_space_id, 'Food & Beverage', 'expense', 'utensils', '#7C6A4A'),
    (p_space_id, 'Shopping', 'expense', 'shopping-bag', '#8A5F52'),
    (p_space_id, 'Transport', 'expense', 'car', '#4F6470'),
    (p_space_id, 'Entertainment', 'expense', 'film', '#5B6F5A'),
    (p_space_id, 'Bills', 'expense', 'receipt', '#2C4A3A'),
    (p_space_id, 'Health', 'expense', 'heart-pulse', '#A05C57'),
    (p_space_id, 'Education', 'expense', 'graduation-cap', '#4F6470'),
    (p_space_id, 'Groceries', 'expense', 'shopping-cart', '#6B7C58'),
    (p_space_id, 'Other', 'expense', 'circle-ellipsis', '#8B8F7F')
  on conflict do nothing;
end;
$$;

-- ---------------------------------------------------------------------------
-- Categories are shared; their space and type are immutable so existing
-- transactions can never point at a category of the wrong type.
-- ---------------------------------------------------------------------------

create or replace function public.guard_category_update()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if new.space_id is distinct from old.space_id
     or new.type is distinct from old.type
     or new.created_at is distinct from old.created_at then
    raise exception 'A category space, type, and creation date cannot be changed.'
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists categories_guard_update on public.categories;
create trigger categories_guard_update
  before update on public.categories
  for each row execute function public.guard_category_update();

-- ---------------------------------------------------------------------------
-- Invitation-only registration.
--
-- The very first account bootstraps the project. Every later auth user must
-- have a live invitation matching their email. The invitation is consumed
-- only by accept_invitation(), never by the sign-up trigger itself.
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_display_name text;
  v_user_count bigint;
  v_has_invitation boolean;
begin
  v_display_name := nullif(btrim(coalesce(new.raw_user_meta_data ->> 'display_name', '')), '');

  if v_display_name is null then
    v_display_name := split_part(coalesce(new.email, 'Member'), '@', 1);
  end if;

  v_display_name := left(coalesce(nullif(btrim(v_display_name), ''), 'Member'), 60);

  select count(*) into v_user_count from auth.users;

  if v_user_count > 1 then
    if new.email is null then
      raise exception 'An invitation is required to create an account.'
        using errcode = 'P0001';
    end if;

    select exists (
      select 1
      from public.invitations invitation
      where invitation.invited_email = lower(btrim(new.email))
        and invitation.accepted_at is null
        and invitation.revoked_at is null
        and invitation.expires_at > now()
        and (
          select count(*)
          from public.shared_members member
          where member.space_id = invitation.space_id
        ) < 2
    ) into v_has_invitation;

    if not v_has_invitation then
      raise exception 'Registration is invitation-only. Ask the space owner for a valid invitation.'
        using errcode = 'P0001';
    end if;
  end if;

  insert into public.profiles (id, display_name)
  values (new.id, v_display_name)
  on conflict (id) do update set display_name = excluded.display_name;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- create_shared_space: first owner + default categories, atomically.
-- ---------------------------------------------------------------------------

create or replace function public.create_shared_space(p_name text)
returns public.shared_spaces
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_name text;
  v_space public.shared_spaces%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Sign in before creating a shared space.'
      using errcode = 'P0001';
  end if;

  if exists (
    select 1 from public.shared_members where user_id = auth.uid()
  ) then
    raise exception 'Your account already belongs to a shared space.'
      using errcode = 'P0001';
  end if;

  v_name := btrim(p_name);
  if char_length(v_name) < 2 or char_length(v_name) > 60 then
    raise exception 'Space names must be between 2 and 60 characters.'
      using errcode = 'P0001';
  end if;

  insert into public.shared_spaces (name, created_by)
  values (v_name, auth.uid())
  returning * into v_space;

  insert into public.shared_members (space_id, user_id, role)
  values (v_space.id, auth.uid(), 'owner');

  perform public.seed_default_categories(v_space.id);

  return v_space;
end;
$$;

-- ---------------------------------------------------------------------------
-- create_invitation: owner only, single pending invitation per email,
-- 1-168 hour expiry, raw token returned exactly once.
-- ---------------------------------------------------------------------------

create or replace function public.create_invitation(
  p_space_id uuid,
  p_email text,
  p_expires_hours integer default 72
)
returns table (token text, expires_at timestamptz)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_email text;
  v_token text;
  v_hash text;
  v_expires timestamptz;
  v_hours integer;
  v_member_count integer;
  v_existing_user uuid;
begin
  if auth.uid() is null then
    raise exception 'Sign in before creating an invitation.'
      using errcode = 'P0001';
  end if;

  if not public.is_space_owner(p_space_id) then
    raise exception 'Only the shared space owner can create invitations.'
      using errcode = 'P0001';
  end if;

  v_email := lower(btrim(p_email));

  if v_email !~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$' then
    raise exception 'Enter a valid email address.'
      using errcode = 'P0001';
  end if;

  select count(*) into v_member_count
  from public.shared_members
  where space_id = p_space_id;

  if v_member_count >= 2 then
    raise exception 'This shared space already has two members.'
      using errcode = 'P0001';
  end if;

  select account.id into v_existing_user
  from auth.users account
  where lower(account.email) = v_email
  limit 1;

  if v_existing_user is not null and exists (
    select 1 from public.shared_members where user_id = v_existing_user
  ) then
    raise exception 'That account already belongs to a shared space.'
      using errcode = 'P0001';
  end if;

  -- Only one live invitation link may exist per space. Creating a new one
  -- invalidates every older pending link.
  update public.invitations
  set revoked_at = now()
  where space_id = p_space_id
    and accepted_at is null
    and revoked_at is null;

  v_hours := coalesce(p_expires_hours, 72);
  if v_hours < 1 or v_hours > 168 then
    raise exception 'Invitations must expire between 1 and 168 hours.'
      using errcode = 'P0001';
  end if;

  v_token := replace(
    gen_random_uuid()::text || gen_random_uuid()::text,
    '-',
    ''
  );
  v_hash := encode(sha256(convert_to(v_token, 'UTF8')), 'hex');
  v_expires := now() + make_interval(hours => v_hours);

  insert into public.invitations (
    space_id,
    invited_email,
    invited_by,
    token_hash,
    expires_at
  )
  values (
    p_space_id,
    v_email,
    auth.uid(),
    v_hash,
    v_expires
  );

  return query select v_token, v_expires;
end;
$$;

-- ---------------------------------------------------------------------------
-- accept_invitation: validates token hash, expiry, single use, and the
-- signed-in email before creating the second membership.
-- ---------------------------------------------------------------------------

create or replace function public.accept_invitation(p_token text)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_token text;
  v_hash text;
  v_invitation public.invitations%rowtype;
  v_email text;
  v_member_count integer;
begin
  if auth.uid() is null then
    raise exception 'Sign in before accepting an invitation.'
      using errcode = 'P0001';
  end if;

  v_token := lower(btrim(coalesce(p_token, '')));
  if v_token !~ '^[a-f0-9]{64}$' then
    raise exception 'This invitation is invalid, expired, or already used.'
      using errcode = 'P0001';
  end if;

  v_hash := encode(sha256(convert_to(v_token, 'UTF8')), 'hex');

  select *
  into v_invitation
  from public.invitations
  where token_hash = v_hash
  for update;

  if not found
     or v_invitation.accepted_at is not null
     or v_invitation.revoked_at is not null
     or v_invitation.expires_at <= now() then
    raise exception 'This invitation is invalid, expired, or already used.'
      using errcode = 'P0001';
  end if;

  select lower(account.email) into v_email
  from auth.users account
  where account.id = auth.uid();

  if v_email is null or v_email <> v_invitation.invited_email then
    raise exception 'This invitation belongs to a different email address.'
      using errcode = 'P0001';
  end if;

  if exists (
    select 1 from public.shared_members where user_id = auth.uid()
  ) then
    raise exception 'Your account already belongs to a shared space.'
      using errcode = 'P0001';
  end if;

  select count(*) into v_member_count
  from public.shared_members
  where space_id = v_invitation.space_id;

  if v_member_count >= 2 then
    raise exception 'This shared space already has two members.'
      using errcode = 'P0001';
  end if;

  insert into public.shared_members (space_id, user_id, role)
  values (v_invitation.space_id, auth.uid(), 'member');

  update public.invitations
  set accepted_at = now(),
      accepted_by = auth.uid()
  where id = v_invitation.id;

  return v_invitation.space_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- revoke_invitation: owner only; accepted or already revoked links return a
-- clear error instead of silently changing state.
-- ---------------------------------------------------------------------------

create or replace function public.revoke_invitation(p_invitation_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_space_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Sign in before revoking an invitation.'
      using errcode = 'P0001';
  end if;

  select space_id into v_space_id
  from public.invitations
  where id = p_invitation_id;

  if v_space_id is null then
    raise exception 'Invitation not found.'
      using errcode = 'P0001';
  end if;

  if not public.is_space_owner(v_space_id) then
    raise exception 'Only the shared space owner can revoke invitations.'
      using errcode = 'P0001';
  end if;

  update public.invitations
  set revoked_at = now()
  where id = p_invitation_id
    and accepted_at is null
    and revoked_at is null;

  if not found then
    raise exception 'This invitation can no longer be revoked.'
      using errcode = 'P0001';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Privileges
-- ---------------------------------------------------------------------------

revoke all on function public.set_updated_at() from public;
revoke all on function public.guard_profile_update() from public;
revoke all on function public.guard_space_update() from public;
revoke all on function public.enforce_member_limit() from public;
revoke all on function public.guard_transaction() from public;
revoke all on function public.guard_category_update() from public;
revoke all on function public.handle_new_user() from public;
revoke all on function public.seed_default_categories(uuid) from public;

revoke all on function public.is_space_member(uuid) from public;
revoke all on function public.is_space_owner(uuid) from public;
revoke all on function public.shares_space_with(uuid) from public;
revoke all on function public.can_view_profile(uuid) from public;

revoke all on function public.create_shared_space(text) from public;
revoke all on function public.create_invitation(uuid, text, integer) from public;
revoke all on function public.accept_invitation(text) from public;
revoke all on function public.revoke_invitation(uuid) from public;

grant execute on function public.is_space_member(uuid) to authenticated;
grant execute on function public.is_space_owner(uuid) to authenticated;
grant execute on function public.shares_space_with(uuid) to authenticated;
grant execute on function public.can_view_profile(uuid) to authenticated;

grant execute on function public.create_shared_space(text) to authenticated;
grant execute on function public.create_invitation(uuid, text, integer) to authenticated;
grant execute on function public.accept_invitation(text) to authenticated;
grant execute on function public.revoke_invitation(uuid) to authenticated;
