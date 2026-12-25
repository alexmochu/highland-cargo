// src/app/api/sync-profile/route.js
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { buildProfilePayload } from "@/lib/supabase/profile";

export async function POST() {
  try {
    const authSupabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await authSupabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const adminSupabase = createServerSupabaseClient();

    const { data: existingProfile, error: selectError } = await adminSupabase
      .from("profiles")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    if (selectError) {
      return NextResponse.json(
        { error: selectError.message || "Failed to fetch profile" },
        { status: 500 }
      );
    }

    if (existingProfile) {
      return NextResponse.json({ success: true, profile: existingProfile });
    }

    const payload = buildProfilePayload(user);
    const { data: newProfile, error: insertError } = await adminSupabase
      .from("profiles")
      .insert([payload])
      .select()
      .single();

    if (insertError) {
      if (insertError.code === "23505") {
        const { data: racedProfile } = await adminSupabase
          .from("profiles")
          .select("*")
          .eq("user_id", user.id)
          .maybeSingle();
        if (racedProfile) {
          return NextResponse.json({ success: true, profile: racedProfile });
        }
      }
      return NextResponse.json(
        { error: insertError.message || "Failed to create profile" },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, profile: newProfile });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Failed to sync profile" },
      { status: 500 }
    );
  }
}
