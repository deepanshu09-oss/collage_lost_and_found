import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  }

  const { data: leaders, error } = await supabase
    .from("profiles")
    .select(
      "id, full_name, student_id, department, role, points, items_found, items_returned, current_streak, reputation_level"
    )
    .order("points", { ascending: false })
    .limit(50);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ leaderboard: leaders ?? [] });
}
