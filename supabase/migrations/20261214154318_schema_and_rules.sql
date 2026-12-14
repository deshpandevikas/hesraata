-- Tables and access rules for Naamakarana.
--
-- Who can do what:
--   visitors (anon):        call submit_entry() only. No reading, no direct writes.
--   logged-in admins:       read everything, change stars and notes only.
--   other logged-in users:  nothing.
--
-- Admin emails live in the admins table and are added by hand in Supabase,
-- so no personal email address is ever in this repo.

-- ---------------------------------------------------------------- tables

create table public.submissions (
  id               uuid primary key default gen_random_uuid(),
  created_at       timestamptz not null default now(),
  sender_name      text not null check (char_length(sender_name) between 1 and 50),
  meaning          text check (char_length(meaning) <= 500),
  do_not_use       text check (char_length(do_not_use) <= 60),
  guess_sex        text check (guess_sex in ('boy', 'girl')),
  guess_date       date,
  guess_weight_kg  numeric(2, 1) check (guess_weight_kg between 2.0 and 4.5),
  guess_looks_like text check (guess_looks_like in ('mom', 'dad')),
  guess_stricter   text check (guess_stricter in ('mom', 'dad')),
  advice           text check (char_length(advice) <= 200),
  notes            text not null default '' check (char_length(notes) <= 2000)
);

create table public.names (
  id            uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.submissions (id) on delete cascade,
  gender        text not null check (gender in ('boy', 'girl')),
  name          text not null check (char_length(name) between 1 and 20),
  starred       boolean not null default false
);

create index names_submission_id_idx on public.names (submission_id);

create table public.admins (
  email text primary key check (email = lower(email))
);

-- ---------------------------------------------------------------- access

alter table public.submissions enable row level security;
alter table public.names       enable row level security;
alter table public.admins      enable row level security;

-- Start from nothing, then grant only what each role needs.
revoke all on public.submissions, public.names, public.admins from anon, authenticated;

grant select on public.submissions, public.names to authenticated;
grant update (notes)   on public.submissions to authenticated;
grant update (starred) on public.names       to authenticated;

-- True when the logged-in user's email is in the admins table.
create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admins
    where email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

create policy "admins read submissions" on public.submissions
  for select to authenticated using (public.is_admin());

create policy "admins update submissions" on public.submissions
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "admins read names" on public.names
  for select to authenticated using (public.is_admin());

create policy "admins update names" on public.names
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- No policies on admins: only the database owner reads it, through is_admin().

-- ---------------------------------------------------------------- saving

-- The only way in for visitors. Saves the entry and its names together:
-- if anything is wrong, nothing is saved. Returns nothing, so a visitor
-- learns nothing about other entries.
create function public.submit_entry(
  sender_name      text,
  boy_names        text[] default '{}',
  girl_names       text[] default '{}',
  meaning          text default null,
  do_not_use       text default null,
  guess_sex        text default null,
  guess_date       date default null,
  guess_weight_kg  numeric default null,
  guess_looks_like text default null,
  guess_stricter   text default null,
  advice           text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_id uuid;
  boys   text[];
  girls  text[];
begin
  -- Drop blank entries and trim spaces before counting.
  select coalesce(array_agg(btrim(n)), '{}') into boys
    from unnest(coalesce(submit_entry.boy_names, '{}')) as n where btrim(n) <> '';
  select coalesce(array_agg(btrim(n)), '{}') into girls
    from unnest(coalesce(submit_entry.girl_names, '{}')) as n where btrim(n) <> '';

  if cardinality(boys) > 3 or cardinality(girls) > 3 then
    raise exception 'At most 3 boy names and 3 girl names' using errcode = '22023';
  end if;

  insert into public.submissions (
    sender_name, meaning, do_not_use, guess_sex, guess_date, guess_weight_kg,
    guess_looks_like, guess_stricter, advice
  ) values (
    btrim(submit_entry.sender_name),
    nullif(btrim(submit_entry.meaning), ''),
    nullif(btrim(submit_entry.do_not_use), ''),
    submit_entry.guess_sex,
    submit_entry.guess_date,
    submit_entry.guess_weight_kg,
    submit_entry.guess_looks_like,
    submit_entry.guess_stricter,
    nullif(btrim(submit_entry.advice), '')
  )
  returning id into new_id;

  insert into public.names (submission_id, gender, name)
    select new_id, 'boy', n from unnest(boys) as n
    union all
    select new_id, 'girl', n from unnest(girls) as n;
end;
$$;

revoke all on function public.submit_entry from public;
grant execute on function public.submit_entry to anon, authenticated;

-- ---------------------------------------------------------------- keep-alive

-- Called weekly by a GitHub job so the free Supabase project is never paused
-- for being idle. Reads no data.
create function public.ping()
returns text
language sql
stable
set search_path = ''
as $$ select 'ok'::text; $$;

revoke all on function public.ping() from public;
grant execute on function public.ping() to anon;
