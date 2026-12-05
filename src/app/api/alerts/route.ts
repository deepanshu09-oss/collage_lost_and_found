import { NextRequest, NextResponse } from "next/server";
import { requireInchargeProfile } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AlertSeverity, getZoneCoordinates } from "@/types/campusfind";

export async function GET() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  }

  const { data, error } = await supabase
    .from("alerts")
    .select("*")
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(20);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ alerts: data ?? [] });
}

export async function POST(request: NextRequest) {
  const { context, errorResponse } = await requireInchargeProfile();
  if (errorResponse || !context) return errorResponse!;

  const admin = createSupabaseAdminClient();
  const db = admin ?? (await createSupabaseServerClient())!;

  const body = (await request.json()) as {
    title: string;
    message: string;
    severity?: AlertSeverity;
    campus_zone?: string;
    item_id?: string | null;
    lat?: number;
    lng?: number;
  };

  if (!body.title?.trim() || !body.message?.trim()) {
    return NextResponse.json(
      { error: "Alert title and message are required." },
      { status: 400 }
    );
  }

  const zone = body.campus_zone || "Main Block";
  const coords = getZoneCoordinates(zone);

  const { data: alert, error } = await db
    .from("alerts")
    .insert({
      title: body.title.trim(),
      message: body.message.trim(),
      severity: body.severity || "urgent",
      campus_zone: zone,
      item_id: body.item_id || null,
      lat: body.lat ?? coords.lat,
      lng: body.lng ?? coords.lng,
      created_by: context.userId,
      created_by_name: context.profile.full_name,
      is_active: true,
    })
    .select("*")
    .single();

  if (error || !alert) {
    return NextResponse.json(
      { error: error?.message ?? "Failed to broadcast alert." },
      { status: 400 }
    );
  }

  await db.from("notifications").insert({
    target_role: "all",
    title: `CAMPUS ALERT: ${alert.title}`,
    body: `${alert.message} (${alert.campus_zone})`,
    kind: "broadcast_alert",
    related_item_id: alert.item_id,
  });

  return NextResponse.json({ alert }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const { context, errorResponse } = await requireInchargeProfile();
  if (errorResponse || !context) return errorResponse!;

  const admin = createSupabaseAdminClient();
  const db = admin ?? (await createSupabaseServerClient())!;

  const body = (await request.json()) as { id: string; is_active: boolean };
  if (!body.id) {
    return NextResponse.json({ error: "Alert ID required." }, { status: 400 });
  }

  const { data, error } = await db
    .from("alerts")
    .update({ is_active: Boolean(body.is_active) })
    .eq("id", body.id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ alert: data });
}
