import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * Creates a Supabase server client for Server Components.
 *
 * Note: Server Components cannot write cookies, so `setAll` is a no-op here.
 * Session writes (token refresh, sign-in, sign-out) are handled by middleware.
 * Always create a new client per request — never share one across requests.
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll() {
          // Server Components cannot set cookies. Middleware handles session writes.
        },
      },
    }
  );
}
