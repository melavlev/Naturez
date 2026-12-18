-- Naturez core schema for the MVP (docs/03-DATA-MODEL.md).
-- Security model: players READ their own rows through RLS. Everything that changes game
-- state (actions, XP, trust, spirits, resources) is written by server code with the
-- service role, never from the browser. Players may only edit their own profile settings.

create type public.path as enum ('planting','foraging','gardening','birding','volunteering');
create type public.stage as enum ('bud','sprout','mature','ancient');
create type public.affinity as enum ('root','earth','flower','wing','wild','guardian');

-- Catalog -------------------------------------------------------------------------------

create table public.species (
  id text primary key,
  name_he text not null,
  name_en text not null,
  epithet_he text not null,
  path public.path not null,
  affinity public.affinity not null,
  base_energy int not null,
  base_power int not null,
  base_resilience int not null,
  base_agility int not null,
  accent_color text not null,
  inspired_by_he text not null,
  branches text[] not null default '{}'
);

create table public.skills (
  id text primary key,
  species_id text not null references public.species(id) on delete cascade,
  name_he text not null,
  name_en text,
  unlock_stage public.stage not null,
  kind text not null check (kind in ('attack','defend','heal','support','disrupt')),
  power int not null default 0,
  effect jsonb not null default '{}'
);
create index skills_species_idx on public.skills(species_id);

create table public.action_types (
  id text primary key,
  path public.path not null,
  name_he text not null,
  name_en text,
  base_xp int not null,
  daily_limit int not null,
  resource text,
  resource_amount int not null default 0,
  green_index_component text not null,
  photos_required int not null default 1,
  in_mvp boolean not null default true
);

-- Players -------------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 40),
  locale text not null default 'he' check (locale in ('he','en')),
  birth_year int check (birth_year between 1900 and 2100),
  is_minor boolean not null default false,        -- set by the server only
  share_public boolean not null default true,
  notifications_per_day int not null default 1 check (notifications_per_day between 0 and 1),
  invited_by uuid references public.profiles(id) on delete set null,
  onboarded_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.naturez (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  species_id text not null references public.species(id),
  nickname text check (char_length(nickname) <= 30),
  stage public.stage not null default 'bud',
  branch text,
  xp int not null default 0 check (xp >= 0),
  satiety int not null default 80 check (satiety between 0 and 100),
  mood int not null default 80 check (mood between 0 and 100),
  energy int not null default 100 check (energy between 0 and 100),
  last_cared_at timestamptz not null default now(),
  is_hibernating boolean not null default false,
  is_active boolean not null default false,
  adopted_at timestamptz not null default now()
);
create index naturez_owner_idx on public.naturez(owner_id);
create index naturez_species_idx on public.naturez(species_id);
create unique index naturez_one_active_per_owner on public.naturez(owner_id) where is_active;

create table public.trees (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  species_name text not null,
  planted_at date not null,
  lat double precision not null,
  lng double precision not null,
  altitude_m double precision,
  treegrow_kit_code text unique,
  leshy_url text,
  status text not null default 'alive' check (status in ('alive','dead','unknown')),
  created_at timestamptz not null default now()
);
create index trees_owner_idx on public.trees(owner_id);

create table public.actions (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.profiles(id) on delete cascade,
  action_type_id text not null references public.action_types(id),
  naturez_id uuid references public.naturez(id) on delete set null,
  tree_id uuid references public.trees(id) on delete set null,
  performed_at timestamptz not null,
  lat double precision,
  lng double precision,
  details jsonb not null default '{}',
  trust_score numeric(3,2),
  status text not null default 'pending' check (status in ('pending','verified','review','rejected')),
  xp_awarded int not null default 0,
  created_at timestamptz not null default now()
);
create index actions_player_time_idx on public.actions(player_id, performed_at desc);
create index actions_type_idx on public.actions(action_type_id);
create index actions_naturez_idx on public.actions(naturez_id);
create index actions_tree_idx on public.actions(tree_id);

create table public.action_photos (
  id uuid primary key default gen_random_uuid(),
  action_id uuid not null references public.actions(id) on delete cascade,
  storage_path text not null,
  phash text not null,
  captured_in_app boolean not null,
  exif_time timestamptz,
  plantnet_result jsonb
);
create index action_photos_action_idx on public.action_photos(action_id);
create index action_photos_phash_idx on public.action_photos(phash);

create table public.verifications (
  id uuid primary key default gen_random_uuid(),
  action_id uuid not null references public.actions(id) on delete cascade,
  check_name text not null,
  passed boolean,
  score_delta numeric(3,2) not null default 0,
  detail jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index verifications_action_idx on public.verifications(action_id);

create table public.resources (
  player_id uuid not null references public.profiles(id) on delete cascade,
  resource text not null,
  amount int not null default 0 check (amount >= 0),
  primary key (player_id, resource)
);

create table public.encounters (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.profiles(id) on delete cascade,
  action_id uuid not null references public.actions(id) on delete cascade,
  species_id text not null references public.species(id),
  choices text[] not null default '{}',
  outcome text check (outcome in ('adopted','bud','skipped')),
  created_at timestamptz not null default now()
);
create index encounters_player_idx on public.encounters(player_id);
create index encounters_action_idx on public.encounters(action_id);
create index encounters_species_idx on public.encounters(species_id);

create table public.buds (
  player_id uuid not null references public.profiles(id) on delete cascade,
  species_id text not null references public.species(id),
  count int not null default 0 check (count >= 0),
  primary key (player_id, species_id)
);
create index buds_species_idx on public.buds(species_id);

create table public.care_events (
  id uuid primary key default gen_random_uuid(),
  naturez_id uuid not null references public.naturez(id) on delete cascade,
  player_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('feed','pet','play','wake')),
  resource text,
  created_at timestamptz not null default now()
);
create index care_events_naturez_idx on public.care_events(naturez_id, created_at desc);
create index care_events_player_idx on public.care_events(player_id);

create table public.invites (
  code text primary key,
  inviter_id uuid not null references public.profiles(id) on delete cascade,
  joined_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  joined_at timestamptz
);
create index invites_inviter_idx on public.invites(inviter_id);
create index invites_joined_idx on public.invites(joined_id);
create index profiles_invited_by_idx on public.profiles(invited_by);

-- Row Level Security --------------------------------------------------------------------

alter table public.species enable row level security;
alter table public.skills enable row level security;
alter table public.action_types enable row level security;
alter table public.profiles enable row level security;
alter table public.naturez enable row level security;
alter table public.trees enable row level security;
alter table public.actions enable row level security;
alter table public.action_photos enable row level security;
alter table public.verifications enable row level security;
alter table public.resources enable row level security;
alter table public.encounters enable row level security;
alter table public.buds enable row level security;
alter table public.care_events enable row level security;
alter table public.invites enable row level security;

-- Catalog: readable by everyone, written only by the service role.
create policy "catalog readable" on public.species for select to anon, authenticated using (true);
create policy "catalog readable" on public.skills for select to anon, authenticated using (true);
create policy "catalog readable" on public.action_types for select to anon, authenticated using (true);

-- Own rows only.
create policy "own profile" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "own profile update" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "own naturez" on public.naturez for select to authenticated using (owner_id = (select auth.uid()));
create policy "own trees" on public.trees for select to authenticated using (owner_id = (select auth.uid()));
create policy "own actions" on public.actions for select to authenticated using (player_id = (select auth.uid()));
create policy "own resources" on public.resources for select to authenticated using (player_id = (select auth.uid()));
create policy "own encounters" on public.encounters for select to authenticated using (player_id = (select auth.uid()));
create policy "own buds" on public.buds for select to authenticated using (player_id = (select auth.uid()));
create policy "own care events" on public.care_events for select to authenticated using (player_id = (select auth.uid()));
create policy "own invites" on public.invites for select to authenticated using (inviter_id = (select auth.uid()));
create policy "own action photos" on public.action_photos for select to authenticated
  using (exists (select 1 from public.actions a where a.id = action_id and a.player_id = (select auth.uid())));
create policy "own verifications" on public.verifications for select to authenticated
  using (exists (select 1 from public.actions a where a.id = action_id and a.player_id = (select auth.uid())));

-- Players may change only these profile columns; is_minor, invited_by and the rest are server-only.
revoke update on public.profiles from authenticated, anon;
grant update (display_name, locale, share_public, notifications_per_day) on public.profiles to authenticated;

-- New players -----------------------------------------------------------------------------

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, locale)
  values (
    new.id,
    left(coalesce(nullif(new.raw_user_meta_data->>'display_name', ''), split_part(new.email, '@', 1), 'naturez'), 40),
    case when new.raw_user_meta_data->>'locale' = 'en' then 'en' else 'he' end
  );
  return new;
end;
$$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Photo storage: private bucket, each player only in their own folder ({player_id}/...).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('action-photos', 'action-photos', false, 8388608, array['image/jpeg','image/png','image/webp']);

create policy "own photo folder read" on storage.objects for select to authenticated
  using (bucket_id = 'action-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own photo folder upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'action-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
