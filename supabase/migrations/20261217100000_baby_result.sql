-- The real answers entered on "The baby is here!" (boy or girl, date, weight
-- and the rest), saved in the database so both parents' phones see the same
-- ones. Before this they lived only on the phone that typed them in.
-- One row, like name_story; admins only, never the public page.
create table public.baby_result (
  id         boolean primary key default true check (id),
  result     jsonb not null default '{}'::jsonb
               check (jsonb_typeof(result) = 'object' and char_length(result::text) <= 2000),
  updated_at timestamptz not null default now()
);

alter table public.baby_result enable row level security;
revoke all on public.baby_result from anon, authenticated;
grant select, insert, update on public.baby_result to authenticated;

create policy "admins read the baby result" on public.baby_result
  for select to authenticated using (public.is_admin());
create policy "admins add the baby result" on public.baby_result
  for insert to authenticated with check (public.is_admin());
create policy "admins change the baby result" on public.baby_result
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
