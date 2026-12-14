-- Slice 9: four more one-tap guesses. All optional, and only the offered
-- answers are accepted.
alter table public.submissions
  add column guess_first_word text check (guess_first_word in ('amma', 'appa')),
  add column guess_hair       text check (guess_hair in ('lots', 'little')),
  add column guess_birth_time text check (guess_birth_time in ('day', 'night')),
  add column guess_spoils     text check (guess_spoils in ('mom', 'dad'));

-- The save function gains the four answers. Same rules as before: visitors can
-- only call this, it saves all or nothing, and it returns nothing.
drop function public.submit_entry(text, text[], text[], text, text, text, date, numeric, text, text, text);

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
  guess_spoils     text default null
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
    guess_first_word, guess_hair, guess_birth_time, guess_spoils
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
    submit_entry.guess_spoils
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
