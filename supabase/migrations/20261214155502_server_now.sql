-- The page checks the deadline against the server's clock when someone
-- presses Send, so a phone with a wrong clock cannot open or close the form.
create function public.server_now()
returns timestamptz
language sql
stable
set search_path = ''
as $$ select now(); $$;

revoke all on function public.server_now() from public;
grant execute on function public.server_now() to anon, authenticated;
