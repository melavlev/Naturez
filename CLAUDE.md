# Naturez — instructions for Claude Code

Naturez is a mobile-first game, powered by TreeGrow, that turns real actions in nature
(planting, foraging, gardening, composting, birding, volunteering) into adopting and raising
"Naturez": original nature spirits with personality. The game exists to get people outside,
connected to nature and to each other. Screen time is a means, never the goal.

Read the spec in `docs/` before building anything. Numbers live in `config/game-balance.json`
(exported from the balance sheet); never hard-code game numbers in components.

## Product rules that the code must protect

1. **Real action first.** Spirits grow only from verified real-world actions and care.
   Battles and app-only activity never grant evolution XP ("חיות").
2. **No dark patterns.** No paid loot boxes, no streak punishment, no guilt.
   At most one push notification per day. A neglected spirit falls asleep ("שינת חורף"); it never dies.
3. **Privacy by default.** Location is read only at the moment of an action, never in the
   background. Public views and share cards show a region, never exact coordinates.
   Strip EXIF GPS before any image is shared. Minors: parental consent, no free chat, sharing off by default.
4. **Safety.** Foraging and remedy content comes only from a reviewed allow-list
   (`content/foraging/`, `content/remedies/`), each item with warnings. Remedies are shown as
   traditional knowledge, never as medical advice. No rewards for reaching dangerous or closed places.
5. **Original IP.** All names, characters and mechanics are our own. Never use names, designs or
   signature elements of existing franchises.
6. **Powered by TreeGrow.** The TreeGrow logo appears on every main screen and on every share card.

## Stack

- Next.js (App Router) + TypeScript, deployed on Vercel (team `melavlev`, project `naturez`).
- PWA first (installable web app). Native apps are out of scope for the MVP.
- Supabase: Auth, Postgres with Row Level Security on every table, Storage for photos.
- Styling: Tailwind CSS with the design tokens in `docs/06-ART-DIRECTION.md`.
- External services: Pl@ntNet API (plant identification). Google Cloud Vision and Instagram
  webhooks are post-MVP.

## Language and layout

- UI language is Hebrew, right-to-left (`<html lang="he" dir="rtl">`). English is the second locale.
- All user-facing strings go through the i18n layer (`messages/he.json`, `messages/en.json`).
  No hard-coded Hebrew or English strings in components.
- Use logical CSS properties (`margin-inline-start`, not `margin-left`).
- Fonts: Suez One (names, speech), Assistant (body), Karantina (sound effects only).

## Secrets

- Never commit secrets. Read them from environment variables only.
- `PLANTNET_API_KEY` is already set in Vercel for all environments. Call Pl@ntNet only from
  server code (route handlers / server actions), never from the browser.
- Supabase is connected through the Vercel integration. Use `NEXT_PUBLIC_SUPABASE_URL` and
  `NEXT_PUBLIC_SUPABASE_ANON_KEY` on the client, and `SUPABASE_SERVICE_ROLE_KEY` on the server only.
  The integration also provides `POSTGRES_URL` and `POSTGRES_URL_NON_POOLING` for migrations.
- The Supabase variables exist only in the Preview and Production environments, not in Development.
  For local work, always pull from Preview:
  `vercel env pull .env.local --environment=preview`.
  `.env*` files are git-ignored.

## How to work

- Build in the milestones of `docs/07-BUILD-PLAN.md`, one at a time. Finish a milestone's
  acceptance criteria before starting the next.
- Game logic (XP, evolution, verification score, battle damage, care decay) lives in pure,
  tested functions under `lib/game/`. UI calls those functions; it does not re-implement rules.
- Write unit tests for every function in `lib/game/` (Vitest). Run `npm test` before every commit.
- Database changes go through SQL migrations in `supabase/migrations/`.
- Keep components small and accessible: real buttons and links, labels on inputs,
  touch targets of at least 44px, text contrast of at least 4.5:1.

## Commands

- `npm run dev` — local dev server
- `npm test` — unit tests
- `npm run lint` — lint and type-check
- `npm run build` — production build

## Spec index

| File | What it holds |
| --- | --- |
| `docs/01-PRD.md` | Goals, audience, MVP scope, user stories, success metrics |
| `docs/02-SCREENS.md` | Every MVP screen and the flows between them |
| `docs/03-DATA-MODEL.md` | Entities, relations and the Postgres schema |
| `docs/04-GAME-RULES.md` | XP, evolution, care, battle and verification rules |
| `docs/05-VERIFICATION.md` | The verification pipeline and external integrations |
| `docs/06-ART-DIRECTION.md` | Ink-and-manga art direction, tokens, components |
| `docs/07-BUILD-PLAN.md` | Milestones, acceptance criteria and suggested prompts |
| `config/game-balance.json` | All game numbers, machine-readable |
