import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  SUPABASE_KEY,
  SUPABASE_URL,
  supabaseReady,
} from "@/lib/supabase/config";

// Keeps the visitor's session fresh. Pages decide what each visitor may see.
export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });
  if (!supabaseReady) return response;

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(list, headers) {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of list) {
          response.cookies.set(name, value, options);
        }
        // Stops caches from storing a response that carries a session.
        for (const [name, value] of Object.entries(headers)) {
          response.headers.set(name, value);
        }
      },
    },
  });
  await supabase.auth.getClaims();
  return response;
}

export const config = {
  matcher: ["/boards/:path*", "/join/:path*", "/login", "/auth/:path*"],
};
