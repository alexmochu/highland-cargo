-- Automatically create a `public.profiles` row whenever a new user is
-- created in `auth.users` (magic link / OTP signup, OAuth, or admin invite),
-- and backfill any existing `auth.users` rows that are missing a profile.
--
-- Apply to your Supabase project via `supabase db push` or the SQL Editor.

create schema if not exists private;

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_full_name text;
  v_first_name text;
  v_last_name text;
  v_avatar_url text;
begin
  if not exists (
    select 1 from public.profiles where user_id = new.id
  ) then
    v_full_name := coalesce(new.raw_user_meta_data ->> 'full_name', '');
    v_first_name := coalesce(new.raw_user_meta_data ->> 'first_name', '');
    v_last_name := coalesce(new.raw_user_meta_data ->> 'last_name', '');
    v_avatar_url := coalesce(new.raw_user_meta_data ->> 'avatar_url', '');

    if v_full_name = '' then
      v_full_name := nullif(trim(v_first_name || ' ' || v_last_name), '');
    end if;

    insert into public.profiles (user_id, email, full_name, avatar_url)
    values (
      new.id,
      coalesce(new.email, ''),
      v_full_name,
      v_avatar_url
    );
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function private.handle_new_user();

-- Backfill any existing auth.users that do not yet have a profiles row.
insert into public.profiles (user_id, email, full_name, avatar_url)
select
  u.id,
  coalesce(u.email, ''),
  nullif(
    trim(
      coalesce(
        nullif(u.raw_user_meta_data ->> 'full_name', ''),
        coalesce(u.raw_user_meta_data ->> 'first_name', '') || ' ' ||
        coalesce(u.raw_user_meta_data ->> 'last_name', '')
      )
    ),
    ''
  ),
  coalesce(u.raw_user_meta_data ->> 'avatar_url', '')
from auth.users u
where not exists (
  select 1 from public.profiles p where p.user_id = u.id
);
