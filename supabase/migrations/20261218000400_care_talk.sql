-- "Tell it about your day" is its own care moment.
alter table public.care_events drop constraint care_events_kind_check;
alter table public.care_events add constraint care_events_kind_check check (kind in ('feed','pet','play','talk','wake'));
