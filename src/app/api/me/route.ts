import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedProfile } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const { context, errorResponse } = await getAuthenticatedProfile();
  if (errorResponse || !context) return errorResponse!;

  const admin = createSupabaseAdminClient();
  const db = admin ?? (await createSupabaseServerClient())!;

  const [{ data: certificates }, { data: notifications }] = await Promise.all([
    db
      .from("certificates")
      .select("*")
      .eq("user_id", context.userId)
      .order("milestone_points", { ascending: true }),
    db
      .from("notifications")
      .select("*")
      .or(
        `user_id.eq.${context.userId},target_role.eq.all,target_role.eq.${context.profile.role}`
      )
      .order("created_at", { ascending: false })
      .limit(25),
  ]);

  return NextResponse.json({
    profile: context.profile,
    certificates: certificates ?? [],
    notifications: notifications ?? [],
  });
}

export async function PATCH(request: NextRequest) {
  const { context, errorResponse } = await getAuthenticatedProfile();
  if (errorResponse || !context) return errorResponse!;

  const body = (await request.json()) as {
    preferred_zone?: string;
    department?: string;
    markNotificationsRead?: boolean;
  };

  const admin = createSupabaseAdminClient();
  const db = admin ?? (await createSupabaseServerClient())!;

  if (body.markNotificationsRead) {
    await db
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", context.userId);
  }

  const updates: Record<string, string> = {};
  if (body.preferred_zone) updates.preferred_zone = body.preferred_zone;
  if (body.department) updates.department = body.department;

  if (Object.keys(updates).length > 0) {
    const { data, error } = await db
      .from("profiles")
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq("id", context.userId)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ profile: data });
  }

  return NextResponse.json({ profile: context.profile });
}
