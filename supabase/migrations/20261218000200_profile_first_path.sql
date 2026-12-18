-- The path a player picks at the end of onboarding (S2). Written by the server only.
alter table public.profiles add column first_path public.path;
