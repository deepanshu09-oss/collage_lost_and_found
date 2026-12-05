import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedProfile } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  }

  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code")?.trim();

  if (code) {
    const { data: cert, error } = await supabase
      .from("certificates")
      .select("*")
      .eq("verification_code", code)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ certificate: cert });
  }

  const { context, errorResponse } = await getAuthenticatedProfile();
  if (errorResponse || !context) return errorResponse!;

  const { data, error } = await supabase
    .from("certificates")
    .select("*")
    .eq("user_id", context.userId)
    .order("milestone_points", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ certificates: data ?? [] });
}
