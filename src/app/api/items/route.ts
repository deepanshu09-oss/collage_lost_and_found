import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedProfile } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getZoneCoordinates } from "@/types/campusfind";

export async function GET(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase is not configured" },
      { status: 503 }
    );
  }

  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type");
  const status = searchParams.get("status");
  const category = searchParams.get("category");
  const color = searchParams.get("color");
  const zone = searchParams.get("zone");
  const q = searchParams.get("q")?.trim();
  const since = searchParams.get("since");

  let query = supabase
    .from("items")
    .select("*")
    .order("created_at", { ascending: false });

  if (type && type !== "all") query = query.eq("type", type);
  if (status && status !== "all") query = query.eq("status", status);
  if (category && category !== "all") query = query.eq("category", category);
  if (color && color !== "all") query = query.eq("color_name", color);
  if (zone && zone !== "all") query = query.eq("campus_zone", zone);

  if (since && since !== "all") {
    const now = Date.now();
    const hours = since === "24h" ? 24 : since === "7d" ? 24 * 7 : 24 * 30;
    const cutoff = new Date(now - hours * 3600 * 1000).toISOString();
    query = query.gte("created_at", cutoff);
  }

  if (q) {
    query = query.or(
      `title.ilike.%${q}%,description.ilike.%${q}%,brand_marks.ilike.%${q}%,campus_zone.ilike.%${q}%`
    );
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ items: data ?? [] });
}

export async function POST(request: NextRequest) {
  const { context, errorResponse } = await getAuthenticatedProfile();
  if (errorResponse || !context) return errorResponse!;

  const admin = createSupabaseAdminClient();
  const db = admin ?? (await createSupabaseServerClient())!;

  const body = (await request.json()) as {
    type: "lost" | "found";
    title: string;
    description?: string;
    category: string;
    color_name: string;
    color_hex: string;
    brand_marks?: string;
    condition?: string;
    campus_zone: string;
    location_detail?: string;
    lat?: number;
    lng?: number;
    event_time?: string;
    image_url?: string | null;
    is_urgent?: boolean;
    tagged_incharge?: boolean;
    incharge_name?: string | null;
    handover_status?: "with_finder" | "submitted_desk" | "n_a";
    verification_question?: string;
  };

  if (!body.title?.trim() || !body.category || !body.color_name || !body.campus_zone) {
    return NextResponse.json(
      { error: "Title, category, color, and campus zone are required." },
      { status: 400 }
    );
  }

  const fallbackCoords = getZoneCoordinates(body.campus_zone);
  const lat = typeof body.lat === "number" ? body.lat : fallbackCoords.lat;
  const lng = typeof body.lng === "number" ? body.lng : fallbackCoords.lng;

  const isFound = body.type === "found";
  const handoverStatus = isFound
    ? body.handover_status === "submitted_desk"
      ? "submitted_desk"
      : "with_finder"
    : "n_a";

  const { data: item, error } = await db
    .from("items")
    .insert({
      type: body.type,
      status: "active",
      title: body.title.trim(),
      description: body.description?.trim() ?? "",
      category: body.category,
      color_name: body.color_name,
      color_hex: body.color_hex,
      brand_marks: body.brand_marks?.trim() ?? "",
      condition: isFound ? body.condition || "Good" : "N/A",
      campus_zone: body.campus_zone,
      location_detail: body.location_detail?.trim() ?? "",
      lat,
      lng,
      event_time: body.event_time || new Date().toISOString(),
      image_url: body.image_url || null,
      is_urgent: Boolean(body.is_urgent),
      tagged_incharge: isFound ? Boolean(body.tagged_incharge) : false,
      incharge_name: isFound && body.tagged_incharge ? body.incharge_name || "Campus Incharge" : null,
      handover_status: handoverStatus,
      verification_question: body.verification_question?.trim() ?? "",
      reporter_id: context.userId,
      reporter_name: context.profile.full_name,
      reporter_student_id: context.profile.student_id,
    })
    .select("*")
    .single();

  if (error || !item) {
    return NextResponse.json(
      { error: error?.message ?? "Could not create item report." },
      { status: 400 }
    );
  }

  // Side effects: notifications & nearby alerts
  if (isFound) {
    await db
      .from("profiles")
      .update({
        items_found: context.profile.items_found + 1,
        updated_at: new Date().toISOString(),
      })
      .eq("id", context.userId);

    if (body.tagged_incharge) {
      await db.from("notifications").insert({
        target_role: "incharge",
        title: `@Incharge Tagged: ${item.title}`,
        body: `${context.profile.full_name} (${context.profile.student_id}) reported a found ${item.color_name} ${item.title} near ${item.campus_zone} [${handoverStatus === "submitted_desk" ? "Submitted to Desk" : "With Finder"}].`,
        kind: "tagged_found",
        related_item_id: item.id,
      });
    }
  } else if (body.is_urgent) {
    await db.from("notifications").insert({
      target_role: "all",
      title: `Nearby Urgent Lost: ${item.title}`,
      body: `Lost near ${item.campus_zone} (${item.color_name} ${item.category}). Keep an eye out and report sightings!`,
      kind: "nearby_lost",
      related_item_id: item.id,
    });
  }

  return NextResponse.json({ item }, { status: 201 });
}
