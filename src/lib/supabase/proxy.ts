import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_ANON_KEY, SUPABASE_URL, isSupabaseConfigured } from "./config";

/** Route prefixes that require login, and the role allowed in each. */
const PROTECTED: { prefix: string; role: "patient" | "provider" }[] = [
  { prefix: "/patient", role: "patient" },
  { prefix: "/provider", role: "provider" },
];

/** Refreshes the Supabase session cookie and guards protected routes. */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  if (!isSupabaseConfigured) return response;

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  // Do not put code between createServerClient and getUser().
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;

  // Admin area: signed-in admins only.
  if (path === "/admin" || path.startsWith("/admin/")) {
    if (!user) {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      url.search = `?next=${encodeURIComponent(path)}`;
      return NextResponse.redirect(url);
    }
    const { data: me } = await supabase.from("profiles").select("is_admin, is_active").eq("id", user.id).single();
    if (!me?.is_admin || !me.is_active) {
      const url = request.nextUrl.clone();
      url.pathname = "/";
      url.search = "";
      return NextResponse.redirect(url);
    }
    return response;
  }
  const guard = PROTECTED.find((p) => path === p.prefix || path.startsWith(`${p.prefix}/`));

  if (guard && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?role=${guard.role}&next=${encodeURIComponent(path)}`;
    return NextResponse.redirect(url);
  }

  // Logged-in users don't need the login / sign-up screens.
  if (user && ["/login", "/register", "/get-started"].includes(path)) {
    const url = request.nextUrl.clone();
    url.pathname = user.user_metadata?.role === "provider" ? "/provider" : "/";
    url.search = "";
    return NextResponse.redirect(url);
  }

  if (guard && user) {
    const role = user.user_metadata?.role;
    if (role && role !== guard.role) {
      const url = request.nextUrl.clone();
      url.pathname = role === "provider" ? "/provider" : "/";
      url.search = "";
      return NextResponse.redirect(url);
    }
  }

  return response;
}
