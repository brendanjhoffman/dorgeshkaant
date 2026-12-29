# Board types: implementation plan

**Goal:** Let a host make a bingo board of any shape or a chutes-and-ladders path.
**Architecture:** `boards` gains a `kind`, `width` and `height`. Both kinds keep their tiles in `tiles` by position. Chutes and ladders are rows in `jumps`, written only through a database function that checks the rules.
**Tech stack:** Next.js 15, Supabase, Vitest.
**Spec:** `docs/superpowers/specs/2026-12-29-board-types-design.md`

## Constraints
- New migration file only; the first one is already applied to the live database.
- The site as deployed today must keep working after the migration, before the new code is merged.
- No ticking, dice or progress tables.

## Tasks
- [x] **1. Database.** `supabase/migrations/20261229230000_board_types.sql`: `create_bingo_board(board_name, board_width, board_height, team_names)`, `create_chutes_board(board_name, board_length, team_names)`, `add_jump(board, from_tile, to_tile)`, table `jumps`. Tests in `tests/board-types.test.ts`. Regenerate `lib/supabase/types.ts`.
- [x] **2. Path layout.** `lib/path.ts`: `pathColumns(length)` and `placeOnPath(position, length)`. Tests in `tests/path.test.ts`.
- [x] **3. Pages.** Type picker on `/boards`; path, chutes and ladders on `/boards/[id]`.
- [x] **4. Check.** Browser run as host and player, desktop and phone; tests, types, lint, build.

## Review focus (each has a test)
- The old `create_board` and `boards.size` still work after the migration, and an existing square board keeps its shape.
- Embedding `tiles` in a `boards` query isn't made ambiguous by the new table.
- A player or another host can't add or remove a chute.
- A tile can't be used twice, including as the start of one and the end of another.
- Six chutes in a row are refused, whatever order they're added in.
