import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedProfile } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const { context, errorResponse } = await getAuthenticatedProfile();
  if (errorResponse || !context) return errorResponse!;

  const admin = createSupabaseAdminClient();
  const db = admin ?? (await createSupabaseServerClient())!;

  let query = db
    .from("claims")
    .select("*, item:items(*)")
    .order("created_at", { ascending: false });

  if (context.profile.role !== "incharge") {
    query = query.eq("claimant_id", context.userId);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ claims: data ?? [] });
}

export async function POST(request: NextRequest) {
  const { context, errorResponse } = await getAuthenticatedProfile();
  if (errorResponse || !context) return errorResponse!;

  const admin = createSupabaseAdminClient();
  const db = admin ?? (await createSupabaseServerClient())!;

  const body = (await request.json()) as {
    item_id: string;
    verification_answer: string;
    handover_code?: string;
  };

  if (!body.item_id || !body.verification_answer?.trim()) {
    return NextResponse.json(
      { error: "Item ID and verification detail are required." },
      { status: 400 }
    );
  }

  const { data: item } = await db
    .from("items")
    .select("*")
    .eq("id", body.item_id)
    .single();

  if (!item) {
    return NextResponse.json({ error: "Item not found." }, { status: 404 });
  }

  if (item.status === "returned") {
    return NextResponse.json(
      { error: "This item has already been returned." },
      { status: 400 }
    );
  }

  const { data: claim, error } = await db
    .from("claims")
    .insert({
      item_id: body.item_id,
      claimant_id: context.userId,
      claimant_name: context.profile.full_name,
      claimant_student_id: context.profile.student_id,
      verification_answer: body.verification_answer.trim(),
      handover_code: body.handover_code?.trim().toUpperCase() || null,
      status: "pending",
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await db.from("notifications").insert({
    target_role: "incharge",
    title: `New Claim Request: ${item.title}`,
    body: `${context.profile.full_name} (${context.profile.student_id}) submitted a claim verification for "${item.title}".`,
    kind: "claim",
    related_item_id: item.id,
  });

  return NextResponse.json({ claim }, { status: 201 });
}
