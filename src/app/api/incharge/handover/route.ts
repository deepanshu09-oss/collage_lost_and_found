import { NextRequest, NextResponse } from "next/server";
import { requireInchargeProfile } from "@/lib/auth";
import {
  CERTIFICATE_MILESTONES,
  calculateHandoverPoints,
  generateHandoverCode,
  generateVerificationCode,
  getReputationLevel,
} from "@/lib/gamification";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Certificate, Profile } from "@/types/campusfind";

export async function POST(request: NextRequest) {
  const { context, errorResponse } = await requireInchargeProfile();
  if (errorResponse || !context) return errorResponse!;

  const admin = createSupabaseAdminClient();
  const db = admin ?? (await createSupabaseServerClient())!;

  const body = (await request.json()) as {
    action: "issue_code" | "verify_handover" | "confirm_desk_drop" | "reject_claim";
    claim_id?: string;
    item_id?: string;
    matched_lost_item_id?: string;
  };

  if (body.action === "issue_code" && body.claim_id) {
    const code = generateHandoverCode();
    const { data: claim, error } = await db
      .from("claims")
      .update({
        handover_code: code,
        status: "code_issued",
        reviewed_by: context.userId,
        updated_at: new Date().toISOString(),
      })
      .eq("id", body.claim_id)
      .select("*, item:items(title)")
      .single();

    if (error || !claim) {
      return NextResponse.json(
        { error: error?.message ?? "Failed to issue handover code." },
        { status: 400 }
      );
    }

    await db.from("notifications").insert({
      user_id: claim.claimant_id,
      title: `Handover Code Issued: ${code}`,
      body: `Show code ${code} at the Incharge Desk to collect your item.`,
      kind: "handover_code",
      related_item_id: claim.item_id,
    });

    return NextResponse.json({ claim, handoverCode: code });
  }

  if (body.action === "reject_claim" && body.claim_id) {
    const { data: claim, error } = await db
      .from("claims")
      .update({
        status: "rejected",
        reviewed_by: context.userId,
        updated_at: new Date().toISOString(),
      })
      .eq("id", body.claim_id)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ claim });
  }

  if (body.action === "confirm_desk_drop" && body.item_id) {
    const { data: item, error } = await db
      .from("items")
      .update({
        handover_status: "submitted_desk",
        tagged_incharge: true,
        incharge_name: context.profile.full_name,
        updated_at: new Date().toISOString(),
      })
      .eq("id", body.item_id)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ item });
  }

  if (body.action === "verify_handover") {
    let targetItemId = body.item_id;

    if (body.claim_id) {
      const { data: claim } = await db
        .from("claims")
        .update({
          status: "approved",
          reviewed_by: context.userId,
          updated_at: new Date().toISOString(),
        })
        .eq("id", body.claim_id)
        .select("*")
        .single();

      if (claim) {
        targetItemId = claim.item_id;
      }
    }

    if (!targetItemId) {
      return NextResponse.json(
        { error: "Item ID or Claim ID is required to verify handover." },
        { status: 400 }
      );
    }

    const { data: item, error: itemError } = await db
      .from("items")
      .select("*")
      .eq("id", targetItemId)
      .single();

    if (itemError || !item) {
      return NextResponse.json({ error: "Item not found." }, { status: 404 });
    }

    if (item.status === "returned") {
      return NextResponse.json(
        { error: "Item is already verified as returned." },
        { status: 400 }
      );
    }

    await db
      .from("items")
      .update({
        status: "returned",
        handover_status: "returned",
        updated_at: new Date().toISOString(),
      })
      .eq("id", item.id);

    if (body.matched_lost_item_id || item.matched_item_id) {
      await db
        .from("items")
        .update({
          status: "returned",
          updated_at: new Date().toISOString(),
        })
        .eq("id", body.matched_lost_item_id || item.matched_item_id);
    }

    // Award points to the finder if this is a found item
    let updatedFinder: Profile | null = null;
    let pointsAwarded = 0;
    let breakdown: { label: string; points: number }[] = [];
    const newCertificates: Certificate[] = [];
    let levelUpFrom: string | null = null;
    let levelUpTo: string | null = null;

    if (item.type === "found") {
      const { data: finder } = await db
        .from("profiles")
        .select("*")
        .eq("id", item.reporter_id)
        .single();

      if (finder) {
        const calc = calculateHandoverPoints({
          taggedIncharge: Boolean(item.tagged_incharge),
          isUrgent: Boolean(item.is_urgent),
          category: item.category,
          createdAt: item.created_at,
        });
        pointsAwarded = calc.total;
        breakdown = calc.breakdown;

        const oldPoints = finder.points ?? 0;
        const newPoints = oldPoints + pointsAwarded;
        const oldLevel = getReputationLevel(oldPoints);
        const newLevel = getReputationLevel(newPoints);

        if (oldLevel !== newLevel) {
          levelUpFrom = oldLevel;
          levelUpTo = newLevel;
        }

        const { data: savedFinder } = await db
          .from("profiles")
          .update({
            points: newPoints,
            items_returned: (finder.items_returned ?? 0) + 1,
            current_streak: (finder.current_streak ?? 0) + 1,
            reputation_level: newLevel,
            updated_at: new Date().toISOString(),
          })
          .eq("id", finder.id)
          .select("*")
          .single();

        updatedFinder = (savedFinder as Profile) ?? null;

        // Check & unlock milestone certificates
        for (const milestone of CERTIFICATE_MILESTONES) {
          if (newPoints >= milestone) {
            const { data: existingCert } = await db
              .from("certificates")
              .select("id")
              .eq("user_id", finder.id)
              .eq("milestone_points", milestone)
              .maybeSingle();

            if (!existingCert) {
              const { data: insertedCert } = await db
                .from("certificates")
                .insert({
                  user_id: finder.id,
                  user_name: finder.full_name,
                  student_id: finder.student_id,
                  milestone_points: milestone,
                  points_at_issue: newPoints,
                  reputation_level: newLevel,
                  verification_code: generateVerificationCode(),
                  incharge_signer: context.profile.full_name,
                })
                .select("*")
                .single();

              if (insertedCert) {
                newCertificates.push(insertedCert as Certificate);
              }
            }
          }
        }

        await db.from("notifications").insert({
          user_id: finder.id,
          title: `+${pointsAwarded} Finder Points Earned!`,
          body: `Your handover of "${item.title}" was verified by ${context.profile.full_name}. Total: ${newPoints} pts (${newLevel}).`,
          kind: newCertificates.length > 0 ? "certificate_unlocked" : "points_awarded",
          related_item_id: item.id,
        });
      }
    }

    return NextResponse.json({
      success: true,
      pointsAwarded,
      breakdown,
      updatedFinder,
      levelUp: levelUpTo ? { from: levelUpFrom, to: levelUpTo } : null,
      newCertificates,
    });
  }

  return NextResponse.json({ error: "Invalid action." }, { status: 400 });
}
