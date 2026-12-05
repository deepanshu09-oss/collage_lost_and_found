import { NextRequest, NextResponse } from "next/server";
import { requireInchargeProfile } from "@/lib/auth";
import { computeSmartMatches } from "@/lib/matching";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { CampusItem } from "@/types/campusfind";

export async function GET() {
  const { errorResponse } = await requireInchargeProfile();
  if (errorResponse) return errorResponse;

  const admin = createSupabaseAdminClient();
  const db = admin ?? (await createSupabaseServerClient())!;

  const { data: items, error } = await db
    .from("items")
    .select("*")
    .neq("status", "returned")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  const matches = computeSmartMatches((items ?? []) as CampusItem[]);
  return NextResponse.json({ matches });
}

export async function POST(request: NextRequest) {
  const { errorResponse } = await requireInchargeProfile();
  if (errorResponse) return errorResponse;

  const admin = createSupabaseAdminClient();
  const db = admin ?? (await createSupabaseServerClient())!;

  const body = (await request.json()) as {
    lost_item_id: string;
    found_item_id: string;
  };

  if (!body.lost_item_id || !body.found_item_id) {
    return NextResponse.json(
      { error: "Both lost_item_id and found_item_id are required." },
      { status: 400 }
    );
  }

  const [{ data: lostItem }, { data: foundItem }] = await Promise.all([
    db.from("items").select("*").eq("id", body.lost_item_id).single(),
    db.from("items").select("*").eq("id", body.found_item_id).single(),
  ]);

  if (!lostItem || !foundItem) {
    return NextResponse.json({ error: "Items not found." }, { status: 404 });
  }

  await Promise.all([
    db
      .from("items")
      .update({ matched_item_id: foundItem.id, status: "claimed" })
      .eq("id", lostItem.id),
    db
      .from("items")
      .update({ matched_item_id: lostItem.id, status: "claimed" })
      .eq("id", foundItem.id),
    db.from("notifications").insert({
      user_id: lostItem.reporter_id,
      title: `Match Found for "${lostItem.title}"!`,
      body: `Campus Incharge matched your lost report with a found "${foundItem.title}" near ${foundItem.campus_zone}. Submit a claim or visit the Incharge Desk.`,
      kind: "match_found",
      related_item_id: foundItem.id,
    }),
  ]);

  return NextResponse.json({ success: true });
}
