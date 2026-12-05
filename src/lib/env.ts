export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
      !process.env.NEXT_PUBLIC_SUPABASE_URL.includes("your-project-ref")
  );
}

export function isSupabaseAdminConfigured(): boolean {
  return Boolean(
    isSupabaseConfigured() &&
      process.env.SUPABASE_SERVICE_ROLE_KEY &&
      !process.env.SUPABASE_SERVICE_ROLE_KEY.includes("your-supabase-service-role-key")
  );
}

export function isGoogleMapsConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_MAP_API_KEY &&
      !process.env.NEXT_PUBLIC_MAP_API_KEY.includes("your-google-maps")
  );
}

export function getCampusName(): string {
  return process.env.NEXT_PUBLIC_CAMPUS_NAME || "CampusFind University";
}
