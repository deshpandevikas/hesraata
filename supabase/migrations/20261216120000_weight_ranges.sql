-- The weight guess becomes three ranges (under 2.8 kg, 2.8 to 3.5 kg, over
-- 3.5 kg) instead of an exact number, because a slider confused people. The
-- exact column goes; safe because the page had not been shared yet.
drop function public.submit_entry(text, text[], text[], text, text, text, date, numeric, text, text, text, text, text, text, text, text, text);

alter table public.submissions drop column guess_weight_kg;
alter table public.submissions
  add column guess_weight text check (guess_weight in ('under', 'middle', 'over'));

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
