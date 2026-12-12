-- Fintrack row-level security, grants, and realtime publication.
--
-- Security model:
--   * Every financial table is protected by RLS.
--   * Membership is verified through SECURITY DEFINER helper functions so
--     policies never recurse into shared_members itself.
--   * Transactions are readable by both members but writable only by their
--     owner. The guard trigger additionally freezes user_id and space_id.
--   * Invitations and space creation are only possible through SECURITY
--     DEFINER RPCs, so no insert/update policies exist for them.

alter table public.profiles enable row level security;
alter table public.shared_spaces enable row level security;
alter table public.shared_members enable row level security;
alter table public.invitations enable row level security;
alter table public.categories enable row level security;
alter table public.transactions enable row level security;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------

drop policy if exists profiles_select_visible on public.profiles;
create policy profiles_select_visible
  on public.profiles
  for select
  to authenticated
  using (public.can_view_profile(id));

drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self
  on public.profiles
  for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- shared_spaces
-- ---------------------------------------------------------------------------

drop policy if exists shared_spaces_select_member on public.shared_spaces;
create policy shared_spaces_select_member
  on public.shared_spaces
  for select
  to authenticated
  using (public.is_space_member(id));

drop policy if exists shared_spaces_update_owner on public.shared_spaces;
create policy shared_spaces_update_owner
  on public.shared_spaces
  for update
  to authenticated
  using (public.is_space_owner(id))
  with check (public.is_space_owner(id));

-- No insert/delete policies: create_shared_space() owns creation.

-- ---------------------------------------------------------------------------
-- shared_members
-- ---------------------------------------------------------------------------

drop policy if exists shared_members_select_member on public.shared_members;
create policy shared_members_select_member
  on public.shared_members
  for select
  to authenticated
  using (public.is_space_member(space_id));

-- Only the owner can remove the other member. The owner cannot remove
-- themselves, and roles cannot be changed through the API.
drop policy if exists shared_members_delete_owner on public.shared_members;
create policy shared_members_delete_owner
  on public.shared_members
  for delete
  to authenticated
  using (
    public.is_space_owner(space_id)
    and role = 'member'
    and user_id <> (select auth.uid())
  );

-- No insert/update policies: memberships come from the RPCs only.

-- ---------------------------------------------------------------------------
-- invitations
-- ---------------------------------------------------------------------------

drop policy if exists invitations_select_owner on public.invitations;
create policy invitations_select_owner
  on public.invitations
  for select
  to authenticated
  using (public.is_space_owner(space_id));

-- No write policies: create/revoke/accept run through SECURITY DEFINER RPCs.
-- The raw token is never stored, only its SHA-256 hash.

-- ---------------------------------------------------------------------------
-- categories
-- ---------------------------------------------------------------------------

drop policy if exists categories_select_member on public.categories;
create policy categories_select_member
  on public.categories
  for select
  to authenticated
  using (public.is_space_member(space_id));

drop policy if exists categories_insert_member on public.categories;
create policy categories_insert_member
  on public.categories
  for insert
  to authenticated
  with check (public.is_space_member(space_id));

drop policy if exists categories_update_member on public.categories;
create policy categories_update_member
  on public.categories
  for update
  to authenticated
  using (public.is_space_member(space_id))
  with check (public.is_space_member(space_id));

drop policy if exists categories_delete_member on public.categories;
create policy categories_delete_member
  on public.categories
  for delete
  to authenticated
  using (public.is_space_member(space_id));

-- ---------------------------------------------------------------------------
-- transactions
-- ---------------------------------------------------------------------------

drop policy if exists transactions_select_member on public.transactions;
create policy transactions_select_member
  on public.transactions
  for select
  to authenticated
  using (public.is_space_member(space_id));

drop policy if exists transactions_insert_own on public.transactions;
create policy transactions_insert_own
  on public.transactions
  for insert
  to authenticated
  with check (
    public.is_space_member(space_id)
    and user_id = (select auth.uid())
  );

drop policy if exists transactions_update_own on public.transactions;
create policy transactions_update_own
  on public.transactions
  for update
  to authenticated
  using (
    public.is_space_member(space_id)
    and user_id = (select auth.uid())
  )
  with check (
    public.is_space_member(space_id)
    and user_id = (select auth.uid())
  );

drop policy if exists transactions_delete_own on public.transactions;
create policy transactions_delete_own
  on public.transactions
  for delete
  to authenticated
  using (
    public.is_space_member(space_id)
    and user_id = (select auth.uid())
  );

-- ---------------------------------------------------------------------------
-- Table grants. RLS does the filtering; grants only make the tables reachable.
-- Anonymous visitors receive no access to application data.
-- ---------------------------------------------------------------------------

grant usage on schema public to anon, authenticated;

revoke all on table public.profiles from anon;
revoke all on table public.shared_spaces from anon;
revoke all on table public.shared_members from anon;
revoke all on table public.invitations from anon;
revoke all on table public.categories from anon;
revoke all on table public.transactions from anon;

grant select, update on table public.profiles to authenticated;
grant select, update on table public.shared_spaces to authenticated;
grant select, delete on table public.shared_members to authenticated;
grant select on table public.invitations to authenticated;
grant select, insert, update, delete on table public.categories to authenticated;
grant select, insert, update, delete on table public.transactions to authenticated;

-- ---------------------------------------------------------------------------
-- Realtime: changes stream to both members of a space. RLS still applies to
-- the realtime subscription payloads.
-- ---------------------------------------------------------------------------

-- Realtime delete events need the old row for RLS evaluation.
alter table public.transactions replica identity full;
alter table public.shared_members replica identity full;
alter table public.categories replica identity full;

do $$
begin
  if exists (
    select 1 from pg_publication where pubname = 'supabase_realtime'
  ) then
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'transactions'
    ) then
      alter publication supabase_realtime add table public.transactions;
    end if;

    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'shared_members'
    ) then
      alter publication supabase_realtime add table public.shared_members;
    end if;

    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'categories'
    ) then
      alter publication supabase_realtime add table public.categories;
    end if;
  end if;
end
$$;
