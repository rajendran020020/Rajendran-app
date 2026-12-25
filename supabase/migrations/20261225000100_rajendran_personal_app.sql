-- Additive setup for the existing public.profiles, public.records tables and
-- private rajendran-files bucket. Existing application columns are preserved.
begin;

alter table public.profiles
  add column if not exists user_id uuid references auth.users(id) on delete cascade,
  add column if not exists full_name text not null default '',
  add column if not exists date_of_birth date,
  add column if not exists country text not null default '',
  add column if not exists occupation text not null default '',
  add column if not exists about text not null default '',
  add column if not exists avatar_path text not null default '',
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name in ('profiles', 'records')
      and column_name = 'user_id' and data_type <> 'uuid'
  ) then
    raise exception 'RAJENDRAN requires profiles.user_id and records.user_id to use uuid. Review the existing schema before retrying this migration.';
  end if;
end
$$;

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles'
      and column_name = 'id' and data_type = 'uuid'
  ) then
    execute 'update public.profiles p set user_id = p.id
      where p.user_id is null
        and exists (select 1 from auth.users u where u.id = p.id)';
  end if;
end
$$;

create unique index if not exists profiles_user_id_unique
  on public.profiles(user_id);

alter table public.records
  add column if not exists id uuid not null default gen_random_uuid(),
  add column if not exists user_id uuid references auth.users(id) on delete cascade,
  add column if not exists section text not null default 'notes',
  add column if not exists title text not null default 'Untitled',
  add column if not exists category text not null default '',
  add column if not exists data jsonb not null default '{}'::jsonb,
  add column if not exists is_favorite boolean not null default false,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

create unique index if not exists records_id_unique
  on public.records(id);
create index if not exists records_user_section_updated_idx
  on public.records(user_id, section, updated_at desc);
create index if not exists records_user_favorite_idx
  on public.records(user_id, is_favorite);

alter table public.profiles enable row level security;
alter table public.records enable row level security;

-- Remove old table policies so a previous permissive policy cannot bypass
-- the owner-only policy required by this app.
do $$
declare
  policy_row record;
begin
  for policy_row in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public' and tablename in ('profiles', 'records')
  loop
    execute format('drop policy %I on %I.%I',
      policy_row.policyname, policy_row.schemaname, policy_row.tablename);
  end loop;
end
$$;

create policy "profiles_owner_only" on public.profiles
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "records_owner_only" on public.records
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create or replace function public.rajendran_set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists rajendran_records_updated_at on public.records;
create trigger rajendran_records_updated_at
  before update on public.records
  for each row execute function public.rajendran_set_updated_at();
drop trigger if exists rajendran_profiles_updated_at on public.profiles;
create trigger rajendran_profiles_updated_at
  before update on public.profiles
  for each row execute function public.rajendran_set_updated_at();

insert into storage.buckets (id, name, public, file_size_limit)
values ('rajendran-files', 'rajendran-files', false, 52428800)
on conflict (id) do update
set public = false, file_size_limit = 52428800;

drop policy if exists "rajendran_files_select_owner" on storage.objects;
drop policy if exists "rajendran_files_insert_owner" on storage.objects;
drop policy if exists "rajendran_files_update_owner" on storage.objects;
drop policy if exists "rajendran_files_delete_owner" on storage.objects;

-- Remove any older broad/object policy that could also grant access to this
-- bucket. Policies explicitly limited to another bucket are left unchanged.
do $$
declare
  policy_row record;
begin
  for policy_row in
    select policyname
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and (
        (
          cmd in ('SELECT', 'DELETE', 'UPDATE', 'ALL')
          and (
            coalesce(qual, 'true') !~* 'bucket_id'
            or coalesce(qual, '') ilike '%rajendran-files%'
          )
        )
        or (
          cmd in ('INSERT', 'UPDATE', 'ALL')
          and (
            coalesce(with_check, 'true') !~* 'bucket_id'
            or coalesce(with_check, '') ilike '%rajendran-files%'
          )
        )
      )
  loop
    execute format('drop policy %I on storage.objects', policy_row.policyname);
  end loop;
end
$$;

create policy "rajendran_files_select_owner" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'rajendran-files'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "rajendran_files_insert_owner" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'rajendran-files'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "rajendran_files_update_owner" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'rajendran-files'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'rajendran-files'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "rajendran_files_delete_owner" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'rajendran-files'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

commit;
