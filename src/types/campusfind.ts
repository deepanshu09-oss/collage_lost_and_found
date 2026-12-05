export type UserRole = "student" | "incharge";

export type ItemType = "lost" | "found";
export type ItemStatus = "active" | "claimed" | "returned" | "archived";
export type HandoverStatus = "with_finder" | "submitted_desk" | "returned" | "n_a";
export type ClaimStatus = "pending" | "code_issued" | "approved" | "rejected";
export type AlertSeverity = "urgent" | "nearby" | "info";

export type ReputationLevel =
  | "Campus Helper"
  | "Honest Scout"
  | "Campus Guardian"
  | "Campus Hero";

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  student_id: string;
  role: UserRole;
  department: string;
  preferred_zone: string;
  points: number;
  items_found: number;
  items_returned: number;
  current_streak: number;
  reputation_level: ReputationLevel;
  created_at: string;
}

export interface CampusItem {
  id: string;
  type: ItemType;
  status: ItemStatus;
  title: string;
  description: string;
  category: string;
  color_name: string;
  color_hex: string;
  brand_marks: string;
  condition: string;
  campus_zone: string;
  location_detail: string;
  lat: number;
  lng: number;
  event_time: string;
  image_url: string | null;
  is_urgent: boolean;
  tagged_incharge: boolean;
  incharge_name: string | null;
  handover_status: HandoverStatus;
  verification_question: string;
  reporter_id: string;
  reporter_name: string;
  reporter_student_id: string;
  matched_item_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface Sighting {
  id: string;
  item_id: string;
  reporter_id: string;
  reporter_name: string;
  campus_zone: string;
  note: string;
  lat: number | null;
  lng: number | null;
  created_at: string;
}

export interface Claim {
  id: string;
  item_id: string;
  claimant_id: string;
  claimant_name: string;
  claimant_student_id: string;
  verification_answer: string;
  handover_code: string | null;
  status: ClaimStatus;
  reviewed_by: string | null;
  created_at: string;
  updated_at: string;
  item?: CampusItem;
}

export interface CampusAlert {
  id: string;
  title: string;
  message: string;
  severity: AlertSeverity;
  campus_zone: string;
  item_id: string | null;
  lat: number | null;
  lng: number | null;
  created_by: string;
  created_by_name: string;
  is_active: boolean;
  created_at: string;
}

export interface Certificate {
  id: string;
  user_id: string;
  user_name: string;
  student_id: string;
  milestone_points: number;
  points_at_issue: number;
  reputation_level: ReputationLevel;
  verification_code: string;
  issued_at: string;
  incharge_signer: string;
}

export interface SmartMatch {
  lostItem: CampusItem;
  foundItem: CampusItem;
  score: number;
  reasons: string[];
}

export interface CampusNotification {
  id: string;
  user_id: string | null;
  target_role: "student" | "incharge" | "all" | null;
  title: string;
  body: string;
  kind: string;
  related_item_id: string | null;
  is_read: boolean;
  created_at: string;
}

export interface ColorSwatch {
  name: string;
  hex: string;
}

export const COLOR_SWATCHES: ColorSwatch[] = [
  { name: "Obsidian Black", hex: "#111827" },
  { name: "Pearl White", hex: "#F9FAFB" },
  { name: "Slate Gray", hex: "#64748B" },
  { name: "Silver Metallic", hex: "#CBD5E1" },
  { name: "Crimson Red", hex: "#EF4444" },
  { name: "Coral Orange", hex: "#F97316" },
  { name: "Amber Gold", hex: "#F59E0B" },
  { name: "Emerald Green", hex: "#10B981" },
  { name: "Teal Cyan", hex: "#06B6D4" },
  { name: "Cobalt Blue", hex: "#3B82F6" },
  { name: "Indigo Navy", hex: "#312E81" },
  { name: "Violet Purple", hex: "#8B5CF6" },
  { name: "Rose Pink", hex: "#EC4899" },
  { name: "Espresso Brown", hex: "#78350F" },
];

export const ITEM_CATEGORIES = [
  "ID Cards & Wallets",
  "Electronics",
  "Keys",
  "Books & Notes",
  "Bags & Backpacks",
  "Accessories & Watches",
  "Water Bottles & Gear",
  "Clothing",
  "Other",
] as const;

export const ITEM_CONDITIONS = ["Mint", "Good", "Fair", "Damaged"] as const;

export interface CampusZoneMeta {
  name: string;
  offsetLat: number;
  offsetLng: number;
  gridX: number;
  gridY: number;
  description: string;
}

export const CAMPUS_ZONES: CampusZoneMeta[] = [
  {
    name: "Main Block",
    offsetLat: 0,
    offsetLng: 0,
    gridX: 50,
    gridY: 46,
    description: "Central Academic Building & Incharge Desk",
  },
  {
    name: "Library",
    offsetLat: 0.0008,
    offsetLng: -0.0009,
    gridX: 28,
    gridY: 30,
    description: "Central Library & Reading Hall",
  },
  {
    name: "Canteen",
    offsetLat: -0.0007,
    offsetLng: 0.0007,
    gridX: 68,
    gridY: 62,
    description: "Student Food Court & Coffee Kiosk",
  },
  {
    name: "Labs",
    offsetLat: 0.0009,
    offsetLng: 0.0008,
    gridX: 74,
    gridY: 28,
    description: "Engineering & Computer Science Labs",
  },
  {
    name: "Hostels",
    offsetLat: -0.0014,
    offsetLng: -0.001,
    gridX: 22,
    gridY: 78,
    description: "Residential Hostels & Common Rooms",
  },
  {
    name: "Sports Ground",
    offsetLat: -0.0009,
    offsetLng: 0.0016,
    gridX: 84,
    gridY: 72,
    description: "Athletics Track, Courts & Gym",
  },
  {
    name: "Parking",
    offsetLat: 0.0013,
    offsetLng: -0.0001,
    gridX: 48,
    gridY: 16,
    description: "North Gate Two-Wheeler & Car Parking",
  },
  {
    name: "Auditorium",
    offsetLat: 0.0001,
    offsetLng: -0.0016,
    gridX: 16,
    gridY: 50,
    description: "Main Seminar & Cultural Auditorium",
  },
];

export const DEFAULT_CAMPUS_CENTER = {
  lat: Number(process.env.NEXT_PUBLIC_CAMPUS_LAT || 28.545),
  lng: Number(process.env.NEXT_PUBLIC_CAMPUS_LNG || 77.1926),
};

export function getZoneCoordinates(zoneName: string): { lat: number; lng: number } {
  const zone = CAMPUS_ZONES.find((z) => z.name === zoneName) ?? CAMPUS_ZONES[0];
  return {
    lat: Number((DEFAULT_CAMPUS_CENTER.lat + zone.offsetLat).toFixed(6)),
    lng: Number((DEFAULT_CAMPUS_CENTER.lng + zone.offsetLng).toFixed(6)),
  };
}

export function findNearestZone(lat: number, lng: number): string {
  let closest = CAMPUS_ZONES[0].name;
  let minDist = Infinity;
  for (const z of CAMPUS_ZONES) {
    const zLat = DEFAULT_CAMPUS_CENTER.lat + z.offsetLat;
    const zLng = DEFAULT_CAMPUS_CENTER.lng + z.offsetLng;
    const dist = Math.hypot(lat - zLat, lng - zLng);
    if (dist < minDist) {
      minDist = dist;
      closest = z.name;
    }
  }
  return closest;
}
