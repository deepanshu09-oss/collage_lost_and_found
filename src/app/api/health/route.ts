import { NextResponse } from "next/server";
import {
  getCampusName,
  isGoogleMapsConfigured,
  isSupabaseAdminConfigured,
  isSupabaseConfigured,
} from "@/lib/env";

export async function GET() {
  return NextResponse.json({
    ok: true,
    supabaseConfigured: isSupabaseConfigured(),
    supabaseAdminConfigured: isSupabaseAdminConfigured(),
    mapsConfigured: isGoogleMapsConfigured(),
    campusName: getCampusName(),
  });
}
