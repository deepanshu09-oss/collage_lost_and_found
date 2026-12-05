import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedProfile } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(
  _request: NextRequest,
  contextRoute: { params: Promise<{ id: string }> }
) {
  const { id } = await contextRoute.params;
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  }

  const { data, error } = await supabase
    .from("sightings")
    .select("*")
    .eq("item_id", id)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ sightings: data ?? [] });
}

export async function POST(
  request: NextRequest,
  contextRoute: { params: Promise<{ id: string }> }
) {
  const { id } = await contextRoute.params;
  const { context, errorResponse } = await getAuthenticatedProfile();
  if (errorResponse || !context) return errorResponse!;

  const admin = createSupabaseAdminClient();
  const db = admin ?? (await createSupabaseServerClient())!;

  const body = (await request.json()) as {
    campus_zone: string;
    note: string;
    lat?: number;
    lng?: number;
  };

  if (!body.campus_zone || !body.note?.trim()) {
    return NextResponse.json(
      { error: "Campus zone and sighting note are required." },
      { status: 400 }
    );
  }

  const { data: item } = await db
    .from("items")
    .select("id, title, reporter_id")
    .eq("id", id)
    .single();

  if (!item) {
    return NextResponse.json({ error: "Item not found." }, { status: 404 });
  }

  const { data: sighting, error } = await db
    .from("sightings")
    .insert({
      item_id: id,
      reporter_id: context.userId,
      reporter_name: context.profile.full_name,
      campus_zone: body.campus_zone,
      note: body.note.trim(),
      lat: body.lat ?? null,
      lng: body.lng ?? null,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  if (item.reporter_id !== context.userId) {
    await db.from("notifications").insert({
      user_id: item.reporter_id,
      title: `New Sighting: ${item.title}`,
      body: `${context.profile.full_name} spotted your item near ${body.campus_zone}: "${body.note.trim()}"`,
      kind: "sighting",
      related_item_id: item.id,
    });
  }

  return NextResponse.json({ sighting }, { status: 201 });
}
