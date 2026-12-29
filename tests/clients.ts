import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../lib/supabase/types";

const url = process.env.TEST_SUPABASE_URL ?? "http://127.0.0.1:54321";
// The fixed key every local Supabase uses; not a secret.
const key =
  process.env.TEST_SUPABASE_KEY ??
  "sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH";

export type Client = SupabaseClient<Database>;
export const visitor = (): Client =>
  createClient(url, key, { auth: { persistSession: false } });

// Hosts use Discord on the site. Email stands in for it here.
export async function newHost() {
  const client = visitor();
  const { error } = await client.auth.signUp({
    email: `${crypto.randomUUID()}@example.com`,
    password: crypto.randomUUID(),
  });
  if (error) throw error;
  return client;
}

export async function newPlayer() {
  const client = visitor();
  const { error } = await client.auth.signInAnonymously();
  if (error) throw error;
  return client;
}
