import { NextRequest, NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { UserRole } from "@/types/campusfind";

interface RegisterBody {
  email?: string;
  password?: string;
  fullName?: string;
  studentId?: string;
  department?: string;
  preferredZone?: string;
  role?: UserRole;
  inchargeAccessCode?: string;
}

export async function POST(request: NextRequest) {
  try {
    const admin = createSupabaseAdminClient();
    if (!admin) {
      return NextResponse.json(
        { error: "Supabase Admin is not configured in .env.local" },
        { status: 503 }
      );
    }

    const body = (await request.json()) as RegisterBody;
    const email = body.email?.trim().toLowerCase();
    const password = body.password ?? "";
    const fullName = body.fullName?.trim();
    const studentId = body.studentId?.trim().toUpperCase();
    const department = body.department?.trim() || "Computer Science";
    const preferredZone = body.preferredZone?.trim() || "Library";
    const requestedRole: UserRole =
      body.role === "incharge" ? "incharge" : "student";

    if (!email || !password || !fullName || !studentId) {
      return NextResponse.json(
        { error: "Email, password, full name, and Student ID are required." },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }

    if (requestedRole === "incharge") {
      const expectedCode = process.env.INCHARGE_ACCESS_CODE;
      if (!expectedCode || body.inchargeAccessCode?.trim() !== expectedCode) {
        return NextResponse.json(
          { error: "Invalid Incharge access code." },
          { status: 403 }
        );
      }
    }

    const { data: created, error: createError } =
      await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          full_name: fullName,
          student_id: studentId,
          role: requestedRole,
        },
      });

    if (createError || !created.user) {
      return NextResponse.json(
        { error: createError?.message ?? "Failed to create account." },
        { status: 400 }
      );
    }

    const { data: profile, error: profileError } = await admin
      .from("profiles")
      .insert({
        id: created.user.id,
        email,
        full_name: fullName,
        student_id: studentId,
        role: requestedRole,
        department,
        preferred_zone: preferredZone,
        points: 0,
        items_found: 0,
        items_returned: 0,
        current_streak: 0,
        reputation_level: "Campus Helper",
      })
      .select("*")
      .single();

    if (profileError) {
      await admin.auth.admin.deleteUser(created.user.id);
      return NextResponse.json(
        { error: profileError.message },
        { status: 400 }
      );
    }

    return NextResponse.json({ profile }, { status: 201 });
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json(
      { error: "Unexpected registration error." },
      { status: 500 }
    );
  }
}
