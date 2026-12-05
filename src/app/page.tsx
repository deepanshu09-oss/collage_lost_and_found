import { CampusFindApp } from "@/components/CampusFindApp";
import {
  getCampusName,
  isGoogleMapsConfigured,
  isSupabaseConfigured,
} from "@/lib/env";

export const dynamic = "force-dynamic";

export default function HomePage() {
  return (
    <CampusFindApp
      supabaseConfigured={isSupabaseConfigured()}
      mapsConfigured={isGoogleMapsConfigured()}
      campusName={getCampusName()}
    />
  );
}
