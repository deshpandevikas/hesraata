-- Slices 10 to 13: the baby hosts the page. Three new optional answers, each
-- limited to the offered values: what the baby will call them, whose side of
-- the family they are from, and a promise to the baby. Also room for longer
-- names, because a name typed in Kannada counts each vowel sign and joining
-- mark as its own character.
alter table public.submissions
  add column relation text check (relation in (
    'ajja', 'ajji', 'muttajja', 'muttajji', 'kaka', 'kaku', 'maushi',
    'mama', 'mami', 'atya', 'anna', 'akka', 'uncle', 'aunty')),
  add column side     text check (side in ('mom', 'dad', 'both')),
  add column promise  text check (promise in ('lullaby', 'story', 'piggyback', 'mischief'));

alter table public.names drop constraint names_name_check;
alter table public.names add constraint names_name_check check (char_length(name) between 1 and 30);

-- The save function gains the three answers. Same rules as before: visitors
-- can only call this, it saves all or nothing, and it returns nothing. Every
-- new argument defaults to empty, so an older page still saves.
drop function public.submit_entry(text, text[], text[], text, text, text, date, numeric, text, text, text, text, text, text, text);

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
  advice           text default null,
  guess_first_word text default null,
  guess_hair       text default null,
  guess_birth_time text default null,
  guess_spoils     text default null,
  relation         text default null,
  side             text default null,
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
    guess_looks_like, guess_stricter, advice,
    guess_first_word, guess_hair, guess_birth_time, guess_spoils,
    relation, side, promise
  ) values (
    btrim(submit_entry.sender_name),
    nullif(btrim(submit_entry.meaning), ''),
    nullif(btrim(submit_entry.do_not_use), ''),
    submit_entry.guess_sex,
    submit_entry.guess_date,
    submit_entry.guess_weight_kg,
    submit_entry.guess_looks_like,
    submit_entry.guess_stricter,
    nullif(btrim(submit_entry.advice), ''),
    submit_entry.guess_first_word,
    submit_entry.guess_hair,
    submit_entry.guess_birth_time,
    submit_entry.guess_spoils,
    submit_entry.relation,
    submit_entry.side,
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
