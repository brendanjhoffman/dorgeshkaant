# Dorgeshkaant Bingo

Old School RuneScape bingo boards for any clan. A host signs in with Discord, sets up a board and shares one link. Players join with their RuneScape name and no account.

Built with Next.js and Supabase. The design is in `docs/superpowers/specs`.

## Run it locally

You need Docker, Node and pnpm.

```bash
pnpm install
npx supabase start          # prints the local URL and publishable key
cp .env.example .env.local  # paste both in
pnpm dev
```

Discord sign-in needs `SUPABASE_AUTH_DISCORD_CLIENT_ID` and `SUPABASE_AUTH_DISCORD_SECRET` set before `supabase start`.

`pnpm test` checks who can do what against the local Supabase, so start that first.

## Connect a hosted Supabase project

1. Create the tables: `npx supabase link`, then `npx supabase db push`.
2. In the [Discord developer portal](https://discord.com/developers/applications), create an application and add the redirect `https://<project-ref>.supabase.co/auth/v1/callback`.
3. In Supabase under Authentication:
   - turn on Discord with that application's client ID and secret
   - turn on anonymous sign-ins and manual linking
   - turn off email sign-in, which the site doesn't use
   - set the site URL to `https://dorgeshkaant.com` and allow the redirect `https://dorgeshkaant.com/auth/callback**`
4. Set the two values from `.env.example` where the site is hosted, then redeploy.

Until step 4 the site runs, but board pages say they aren't open yet.

Before sharing it widely, turn on CAPTCHA for sign-ins. The join form will need the matching widget.
