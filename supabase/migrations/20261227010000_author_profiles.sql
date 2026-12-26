create table if not exists public.author_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  name text not null,
  handle text not null,
  role text not null,
  city text not null default '',
  bio text not null default '',
  rating numeric(2, 1) check (rating >= 0 and rating <= 5),
  is_public boolean not null default false,
  updated_at timestamptz not null default now()
);

alter table public.author_profiles enable row level security;

revoke all on public.author_profiles from anon, authenticated;
grant select on public.author_profiles to anon, authenticated;
grant insert (user_id, name, handle, role, city, bio, is_public)
  on public.author_profiles to authenticated;
grant update (name, handle, role, city, bio, is_public)
  on public.author_profiles to authenticated;
grant delete on public.author_profiles to authenticated;

drop policy if exists "Anyone can view public author profiles" on public.author_profiles;
create policy "Anyone can view public author profiles"
  on public.author_profiles
  for select
  to anon, authenticated
  using (is_public);

drop policy if exists "Authors manage their own profile" on public.author_profiles;
create policy "Authors manage their own profile"
  on public.author_profiles
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create or replace function public.set_author_profile_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_author_profile_updated_at on public.author_profiles;
create trigger set_author_profile_updated_at
  before update on public.author_profiles
  for each row
  execute function public.set_author_profile_updated_at();
