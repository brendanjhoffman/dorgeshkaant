# Hosts sign in, players join by link

Approved by Brendan on 2026-12-29.

## Why
Dorgeshkaant was hard-coded for one clan's event. It should become a bingo tool any clan can use. Asking a whole clan to make accounts would stop people joining, so only the host signs in.

## What it does
1. A host signs in with Discord, creates a board with teams, and gets one invite link.
2. A player opens the link, types their RuneScape name, picks a team and is in. No login is shown.
3. Everyone on a board sees its tiles, teams and players. Only the host can edit them.
4. The host can remove players, lock teams and replace the link.

## Not in this piece
- Ticking tiles. Brendan deferred it (count right away, or wait for host approval?) until sign-in and the site exist. No progress table is created yet.
- Tile pictures, live updates, CAPTCHA.

## Approaches
- **Invite link plus Supabase anonymous sign-in (chosen).** Each player gets a real user id, so database rules can tell players apart. Clearing the browser or changing device means joining again.
- **Shared team password.** No per-player identity: can't show who did what or remove one person.
- **Server-only access with our own cookies.** Same result, but rebuilds what Supabase provides.

## Calls made while writing this up
- Locking teams stops both switching and new joins. The host unlocks to let someone in.
- RuneScape names are unique per board; spaces, `_` and `-` count as the same character, as they do in game. A returning player whose old entry exists is told to ask the host to remove it.
- Removing a player does not ban them. Replace the link as well to keep them out.
- Boards are square, 3x3 to 7x7, with 1 to 12 teams.
- An anonymous player who later signs in with Discord keeps their place (identity linking).
- Anonymous sign-in runs in the browser, because Supabase limits it per IP address and server calls would all share one.
- Opening an invite link creates no user until the form is submitted, so link previews cost nothing.
- The 2025 event pages stay, with the old home page moved to `/2025`.
