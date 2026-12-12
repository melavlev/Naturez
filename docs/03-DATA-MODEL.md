# 03 · מודל נתונים

בסיס הנתונים הוא Postgres ב-Supabase. בכל טבלה יש Row Level Security: שחקן רואה ועורך רק את הנתונים שלו, ונתונים ציבוריים נקראים דרך views שמסתירות מיקום מדויק.

## ישויות

| ישות | מה היא מייצגת |
| --- | --- |
| `profiles` | שחקן: שם תצוגה, שפה, גיל, הגדרות פרטיות |
| `crews` / `crew_members` | חבורות והחברים בהן |
| `species` | קטלוג הרוחות (שורשון, חרובית…), נתוני בסיס וזיקה |
| `skills` | כישורים של כל רוח, והשלב שבו הם נפתחים |
| `naturez` | רוח שאומצה בידי שחקן: שלב, ענף, חיות, מדדי טיפוח |
| `action_types` | סוגי פעולות: שביל, חיות בסיס, מגבלה יומית, משאב |
| `actions` | פעולה שדווחה: סוג, זמן, מיקום, ציון אמינות, חיות שהוענקו |
| `action_photos` | תמונות של פעולה: נתיב באחסון, hash, תוצאת זיהוי |
| `verifications` | כל בדיקה שבוצעה על פעולה ותוצאתה |
| `trees` | עץ פיזי: מין, מיקום, קוד ערכה, קישור ל-Leshy |
| `tree_moments` | רגעי שיא בחיי עץ |
| `resources` | מלאי משאבים של שחקן (מים, צמחי בר, אדמה טובה, זרע זהב) |
| `encounters` | הזדמנות מפגש שנוצרה מפעולה, ותוצאתה |
| `buds` | ניצנים שנצברו מניסיונות אימוץ שלא הצליחו |
| `care_events` | רגעי טיפוח (הזנה, ליטוף, משחק) |
| `duels` / `duel_turns` | דו-קרבות ותורותיהם |
| `journal_pages` / `journal_unlocks` | עמודי יומן הרוח ומי פתח אותם |
| `swaps` | מוצרי סופר שהוחלפו בתוצרת עצמית |
| `invites` | קישורי הזמנה, ומי הצטרף דרכם |
| `green_index_daily` | חישוב יומי של מדד הירוק הכפול לכל שחקן |

## סכמה (טיוטה ל-migration ראשון)

```sql
create type path as enum ('planting','foraging','gardening','birding','volunteering');
create type stage as enum ('bud','sprout','mature','ancient');
create type affinity as enum ('root','earth','flower','wing','wild','guardian');

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null,
  locale text not null default 'he',
  birth_year int,
  is_minor boolean not null default false,   -- set by the server from birth_year at sign-up
  share_public boolean not null default true,
  notifications_per_day int not null default 1 check (notifications_per_day between 0 and 1),
  invited_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

create table species (
  id text primary key,                -- 'shorshon', 'haruvit', ...
  name_he text not null, name_en text not null,
  epithet_he text not null,           -- 'הנבון'
  path path not null,
  affinity affinity not null,
  base_energy int not null, base_power int not null,
  base_resilience int not null, base_agility int not null,
  accent_color text not null,
  inspired_by_he text not null        -- 'אלון התבור'
);

create table skills (
  id text primary key,
  species_id text not null references species(id),
  name_he text not null, name_en text not null,
  unlock_stage stage not null,
  kind text not null check (kind in ('attack','defend','heal','support','disrupt')),
  power int not null default 0,
  effect jsonb not null default '{}'
);

create table naturez (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles(id) on delete cascade,
  species_id text not null references species(id),
  nickname text,
  stage stage not null default 'bud',
  branch text,                        -- set at 'mature'
  xp int not null default 0,
  satiety int not null default 80 check (satiety between 0 and 100),
  mood int not null default 80 check (mood between 0 and 100),
  energy int not null default 100 check (energy between 0 and 100),
  last_cared_at timestamptz not null default now(),
  is_hibernating boolean not null default false,
  is_active boolean not null default false,
  adopted_at timestamptz not null default now()
);

create table action_types (
  id text primary key,                -- 'plant_tree', 'water_tree', ...
  path path not null,
  name_he text not null, name_en text not null,
  base_xp int not null,
  daily_limit int not null,
  resource text,                      -- 'water','wild_plants','good_soil','seeds','golden_seed'
  resource_amount int not null default 0,
  green_index_component text not null,
  photos_required int not null default 1,
  in_mvp boolean not null default true
);

create table trees (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles(id) on delete cascade,
  species_name text not null,
  planted_at date not null,
  lat double precision not null, lng double precision not null,
  altitude_m double precision,
  treegrow_kit_code text unique,
  leshy_url text,
  status text not null default 'alive' check (status in ('alive','dead','unknown'))
);

create table actions (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references profiles(id) on delete cascade,
  action_type_id text not null references action_types(id),
  naturez_id uuid references naturez(id),
  tree_id uuid references trees(id),
  performed_at timestamptz not null,
  lat double precision, lng double precision,
  details jsonb not null default '{}',     -- species, kg, replaced product...
  trust_score numeric(3,2),                -- 0.00 - 1.20
  status text not null default 'pending' check (status in ('pending','verified','review','rejected')),
  xp_awarded int not null default 0,
  crew_id uuid,
  created_at timestamptz not null default now()
);

create table action_photos (
  id uuid primary key default gen_random_uuid(),
  action_id uuid not null references actions(id) on delete cascade,
  storage_path text not null,
  phash text not null,                     -- perceptual hash for duplicate checks
  captured_in_app boolean not null,
  exif_time timestamptz,
  plantnet_result jsonb
);

create table verifications (
  id uuid primary key default gen_random_uuid(),
  action_id uuid not null references actions(id) on delete cascade,
  check_name text not null,                -- 'duplicate','plantnet','kit_code','event_code','peer','context'
  passed boolean,
  score_delta numeric(3,2) not null default 0,
  detail jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table resources (
  player_id uuid not null references profiles(id) on delete cascade,
  resource text not null,
  amount int not null default 0 check (amount >= 0),
  primary key (player_id, resource)
);

create table encounters (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references profiles(id) on delete cascade,
  action_id uuid not null references actions(id),
  species_id text not null references species(id),
  outcome text check (outcome in ('adopted','bud','skipped')),
  created_at timestamptz not null default now()
);

create table duels (
  id uuid primary key default gen_random_uuid(),
  challenger_id uuid not null references profiles(id),
  opponent_id uuid not null references profiles(id),
  challenger_naturez uuid not null references naturez(id),
  opponent_naturez uuid not null references naturez(id),
  season text not null,
  winner_id uuid references profiles(id),
  created_at timestamptz not null default now()
);
```

שאר הטבלאות (`crews`, `crew_members`, `tree_moments`, `buds`, `care_events`, `duel_turns`, `journal_pages`, `journal_unlocks`, `swaps`, `invites`, `green_index_daily`) יוגדרו באותה רוח ב-migration של אבן הדרך שבה הן נדרשות.

## כללי RLS

- `profiles`, `naturez`, `actions`, `resources`, `trees`: השחקן קורא וכותב רק שורות שה-`owner_id` או ה-`player_id` שלהן הוא `auth.uid()`.
- `species`, `skills`, `action_types`, `journal_pages`: קריאה לכולם, כתיבה רק בצד השרת.
- `xp_awarded`, `trust_score`, `status`: נכתבים רק בצד השרת (service role), אף פעם לא מהלקוח.
- view ציבורי `public_trees`: מעגל את המיקום ל-0.01 מעלה (כקילומטר), ומסתיר את ה-owner כשהשיתוף כבוי.

## אחסון תמונות

- דלי `action-photos` פרטי. השרת יוצר גרסה מוקטנת בלי EXIF לשיתוף.
- נתיב: `{player_id}/{action_id}/{n}.jpg`.
