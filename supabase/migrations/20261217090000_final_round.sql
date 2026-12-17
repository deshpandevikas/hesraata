-- The final round, all additions: a limit on how many entries can be sent,
-- a record of every star, a mark for the parents' own entries, a date for each
-- promise kept, and the birth announcement. Nothing existing is removed.

-- ---------------------------------------------------------------- the parents' own entries, promises kept

-- The parents fill in the public form too, then mark their entries here, so
-- they are left out of the scores and shown on their own in the keepsake.
alter table public.submissions
  add column from_parents    boolean not null default false,
  add column promise_kept_on date;

-- Admins could already change notes; now also these two.
grant update (from_parents, promise_kept_on) on public.submissions to authenticated;

-- ---------------------------------------------------------------- star history

-- Every time a name is starred or unstarred, by whom and when, for the story
-- of how the name was chosen. Written only by the trigger below: nobody can
-- add, change or remove a row by hand, and visitors cannot read it.
create table public.star_history (
  id         bigint generated always as identity primary key,
  name_id    uuid not null references public.names (id) on delete cascade,
  starred    boolean not null,
  changed_at timestamptz not null default now(),
  changed_by text
);

create index star_history_name_id_idx on public.star_history (name_id);

alter table public.star_history enable row level security;
revoke all on public.star_history from anon, authenticated;
grant select on public.star_history to authenticated;

create policy "admins read star history" on public.star_history
  for select to authenticated using (public.is_admin());

create function public.log_star()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.starred is distinct from old.starred then
    insert into public.star_history (name_id, starred, changed_by)
      values (new.id, new.starred, auth.jwt() ->> 'email');
  end if;
  return new;
end;
$$;

revoke all on function public.log_star() from public, anon, authenticated;

create trigger names_log_star
  after update of starred on public.names
  for each row execute function public.log_star();

-- ---------------------------------------------------------------- announcement

-- After the birth, the public page becomes the announcement. At most one row
-- (the key can only be true). Everyone may read it; only admins write it.
-- The names in it are typed by the parents, so no visitor ever reads an entry.
create table public.announcement (
  id             boolean primary key default true check (id),
  baby_name      text not null check (char_length(baby_name) between 1 and 40),
  birth_date     date not null,
  message        text check (char_length(message) <= 300),
  suggested_by   text check (char_length(suggested_by) <= 100),
  closest_first  text check (char_length(closest_first) <= 60),
  closest_second text check (char_length(closest_second) <= 60),
  closest_third  text check (char_length(closest_third) <= 60),
  updated_at     timestamptz not null default now()
);

alter table public.announcement enable row level security;
revoke all on public.announcement from anon, authenticated;
grant select on public.announcement to anon, authenticated;
grant insert, update, delete on public.announcement to authenticated;

create policy "anyone reads the announcement" on public.announcement
  for select to anon, authenticated using (true);
create policy "admins add the announcement" on public.announcement
  for insert to authenticated with check (public.is_admin());
create policy "admins change the announcement" on public.announcement
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins remove the announcement" on public.announcement
  for delete to authenticated using (public.is_admin());

-- "Why we chose this name": for the keepsake only, never the public page, so
-- it lives apart from the announcement, readable by admins alone.
create table public.name_story (
  id         boolean primary key default true check (id),
  why_chosen text not null default '' check (char_length(why_chosen) <= 3000)
);

alter table public.name_story enable row level security;
revoke all on public.name_story from anon, authenticated;
grant select, insert, update on public.name_story to authenticated;

create policy "admins read the name story" on public.name_story
  for select to authenticated using (public.is_admin());
create policy "admins add the name story" on public.name_story
  for insert to authenticated with check (public.is_admin());
create policy "admins change the name story" on public.name_story
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------- entry limit

-- The link sits in WhatsApp groups. Twenty people sending a few times each
-- never get near 500, but a script could otherwise fill the free database.
-- Same function as before, with the limit check added first.
drop function public.submit_entry(text, text[], text[], text, text, text, date, text, text, text, text, text, text, text, text, text, text);

create function public.submit_entry(
  sender_name      text,
  boy_names        text[] default '{}',
  girl_names       text[] default '{}',
  meaning          text default null,
  do_not_use       text default null,
  guess_sex        text default null,
  guess_date       date default null,
  guess_weight     text default null,
  guess_looks_like text default null,
  guess_stricter   text default null,
  advice           text default null,
  guess_first_word text default null,
  guess_hair       text default null,
  guess_birth_time text default null,
  guess_spoils     text default null,
  relation         text default null,
  promise          text default null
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
  -- 54000 is Postgres's code for "a limit was reached".
  if (select count(*) from public.submissions) >= 500 then
    raise exception 'The entry limit has been reached' using errcode = '54000';
  end if;

  -- Drop blank entries and trim spaces before counting.
  select coalesce(array_agg(btrim(n)), '{}') into boys
    from unnest(coalesce(submit_entry.boy_names, '{}')) as n where btrim(n) <> '';
  select coalesce(array_agg(btrim(n)), '{}') into girls
    from unnest(coalesce(submit_entry.girl_names, '{}')) as n where btrim(n) <> '';

  if cardinality(boys) > 3 or cardinality(girls) > 3 then
    raise exception 'At most 3 boy names and 3 girl names' using errcode = '22023';
  end if;

  insert into public.submissions (
    sender_name, meaning, do_not_use, guess_sex, guess_date, guess_weight,
    guess_looks_like, guess_stricter, advice,
    guess_first_word, guess_hair, guess_birth_time, guess_spoils,
    relation, promise
  ) values (
    btrim(submit_entry.sender_name),
    nullif(btrim(submit_entry.meaning), ''),
    nullif(btrim(submit_entry.do_not_use), ''),
    submit_entry.guess_sex,
    submit_entry.guess_date,
    submit_entry.guess_weight,
    submit_entry.guess_looks_like,
    submit_entry.guess_stricter,
    nullif(btrim(submit_entry.advice), ''),
    submit_entry.guess_first_word,
    submit_entry.guess_hair,
    submit_entry.guess_birth_time,
    submit_entry.guess_spoils,
    submit_entry.relation,
    submit_entry.promise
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
