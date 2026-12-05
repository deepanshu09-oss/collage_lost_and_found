import { CampusItem, SmartMatch } from "@/types/campusfind";

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 2)
  );
}

function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function computeSmartMatches(items: CampusItem[]): SmartMatch[] {
  const lostItems = items.filter((i) => i.type === "lost" && i.status === "active");
  const foundItems = items.filter((i) => i.type === "found" && i.status !== "returned");

  const matches: SmartMatch[] = [];

  for (const lost of lostItems) {
    for (const found of foundItems) {
      let score = 0;
      const reasons: string[] = [];

      if (lost.category === found.category) {
        score += 35;
        reasons.push(`Same category (${lost.category})`);
      }

      if (lost.color_name.toLowerCase() === found.color_name.toLowerCase()) {
        score += 25;
        reasons.push(`Color match (${lost.color_name})`);
      }

      const dist = haversineMeters(lost.lat, lost.lng, found.lat, found.lng);
      if (lost.campus_zone === found.campus_zone) {
        score += 20;
        reasons.push(`Same zone (${lost.campus_zone})`);
      } else if (dist <= 250) {
        score += 12;
        reasons.push(`Nearby (${Math.round(dist)}m apart)`);
      }

      const lostTokens = tokenize(`${lost.title} ${lost.brand_marks} ${lost.description}`);
      const foundTokens = tokenize(`${found.title} ${found.brand_marks} ${found.description}`);
      let overlap = 0;
      lostTokens.forEach((tok) => {
        if (foundTokens.has(tok)) overlap += 1;
      });
      if (overlap > 0) {
        const kwScore = Math.min(20, overlap * 7);
        score += kwScore;
        reasons.push(`${overlap} keyword match${overlap > 1 ? "es" : ""}`);
      }

      if (score >= 45) {
        matches.push({
          lostItem: lost,
          foundItem: found,
          score: Math.min(100, score),
          reasons,
        });
      }
    }
  }

  return matches.sort((a, b) => b.score - a.score);
}
