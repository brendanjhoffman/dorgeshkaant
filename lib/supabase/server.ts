import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { SUPABASE_KEY, SUPABASE_URL } from "./config";
import type { Database } from "./types";

export async function createClient() {
  const store = await cookies();
  return createServerClient<Database>(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => store.getAll(),
      setAll(list) {
        try {
          for (const { name, value, options } of list) {
            store.set(name, value, options);
          }
        } catch {
          // Pages can't set cookies while rendering. The middleware does it.
        }
      },
    },
  });
}

type Client = Awaited<ReturnType<typeof createClient>>;

/** Who is visiting. Players who joined by link are anonymous. */
export async function getVisitor(supabase: Client) {
  const { data } = await supabase.auth.getClaims();
  if (!data) return null;
  return {
    id: data.claims.sub,
    isAnonymous: data.claims.is_anonymous === true,
  };
}
