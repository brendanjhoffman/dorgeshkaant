export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

/** False until the site is pointed at a Supabase project. */
export const supabaseReady = Boolean(SUPABASE_URL && SUPABASE_KEY);
