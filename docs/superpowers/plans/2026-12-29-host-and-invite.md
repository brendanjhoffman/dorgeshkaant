# Host sign-in and invite links: implementation plan

**Goal:** Let a host sign in, set up a board and invite players who have no account.
**Architecture:** Access rules live in Postgres (row-level security plus a few functions). Next.js pages read through the visitor's own session; no service key is used by the site.
**Tech stack:** Next.js 15, Supabase (`@supabase/ssr`), Vitest.
**Spec:** `docs/superpowers/specs/2026-12-29-host-and-invite-design.md`

## Constraints
- No tile-ticking code or tables.
- The site must still build and serve the old pages when Supabase isn't configured.
- Next.js and React move to patched releases, since this adds server actions to a public site.

## Tasks
- [x] **1. Database.** `supabase/migrations/*_boards_and_invites.sql`: tables `boards`, `teams`, `tiles`, `players`, `invites`; functions `create_board`, `get_invite`, `join_board`, `switch_team`, `replace_invite`. Tests in `tests/access.test.ts`, run against a local Supabase.
- [x] **2. Sessions.** `lib/supabase/{config,client,server}.ts`, `middleware.ts`, `/login`, `/auth/callback`, `lib/safe-next.ts` with a unit test.
- [x] **3. Host pages.** `/boards` (list, create) and `/boards/[id]` (tiles, teams, players, invite link, lock).
- [x] **4. Player pages.** `/join/[code]` and team switching on `/boards/[id]`.
- [x] **5. Site shell.** New home page and sidebar; old home page to `/2025`.
- [x] **6. Check.** Browser run as host and as player on desktop and phone sizes; tests, types, lint and build; README setup steps.

## Review focus (each has a test)
- An anonymous player calling `create_board` directly is refused.
- A player on one board can't read another board, or the invite code of their own.
- Joining a team id that belongs to a different board is refused.
- An old invite code stops working once replaced.
- A `next` address pointing off-site is ignored after sign-in.
