import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { Profile } from "@/types/campusfind";

export interface AuthContext {
  userId: string;
  profile: Profile;
}

export async function getAuthenticatedProfile(): Promise<{
  context: AuthContext | null;
  errorResponse: NextResponse | null;
}> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      context: null,
      errorResponse: NextResponse.json(
        { error: "Supabase is not configured. Add keys to .env.local." },
        { status: 503 }
      ),
    };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      context: null,
      errorResponse: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  const admin = createSupabaseAdminClient();
  const db = admin ?? supabase;

  const { data: profile, error: profileError } = await db
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    return {
      context: null,
      errorResponse: NextResponse.json(
        { error: "User profile not found" },
        { status: 404 }
      ),
    };
  }

  return {
    context: {
      userId: user.id,
      profile: profile as Profile,
    },
    errorResponse: null,
  };
}

export async function requireInchargeProfile(): Promise<{
  context: AuthContext | null;
  errorResponse: NextResponse | null;
}> {
  const { context, errorResponse } = await getAuthenticatedProfile();
  if (errorResponse || !context) {
    return { context: null, errorResponse };
  }

  if (context.profile.role !== "incharge") {
    return {
      context: null,
      errorResponse: NextResponse.json(
        { error: "Forbidden: Incharge privileges required" },
        { status: 403 }
      ),
    };
  }

  return { context, errorResponse: null };
}
