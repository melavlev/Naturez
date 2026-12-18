-- XP earned on a path while no spirit of that path is active waits here for the next spirit.
create table public.xp_pools (
  player_id uuid not null references public.profiles(id) on delete cascade,
  path public.path not null,
  xp int not null default 0 check (xp >= 0),
  primary key (player_id, path)
);
alter table public.xp_pools enable row level security;
create policy "own xp pools" on public.xp_pools for select to authenticated using (player_id = (select auth.uid()));

-- Atomic increments, callable only by the server (service role).
create function public.add_resource(p_player uuid, p_resource text, p_amount int)
returns int
language sql
security invoker
set search_path = ''
as $$
  insert into public.resources (player_id, resource, amount)
  values (p_player, p_resource, greatest(p_amount, 0))
  on conflict (player_id, resource) do update set amount = greatest(public.resources.amount + p_amount, 0)
  returning amount;
$$;

create function public.add_pool_xp(p_player uuid, p_path public.path, p_xp int)
returns int
language sql
security invoker
set search_path = ''
as $$
  insert into public.xp_pools (player_id, path, xp)
  values (p_player, p_path, greatest(p_xp, 0))
  on conflict (player_id, path) do update set xp = greatest(public.xp_pools.xp + p_xp, 0)
  returning xp;
$$;

revoke execute on function public.add_resource(uuid, text, int) from public, anon, authenticated;
revoke execute on function public.add_pool_xp(uuid, public.path, int) from public, anon, authenticated;
grant execute on function public.add_resource(uuid, text, int) to service_role;
grant execute on function public.add_pool_xp(uuid, public.path, int) to service_role;
