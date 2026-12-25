/**
 * Builds the default `profiles` insert payload from a Supabase Auth user object.
 * @param {import("@supabase/supabase-js").User} user
 */
export function buildProfilePayload(user) {
  const metadata = user?.user_metadata || {};
  const fullName = metadata.full_name || "";
  const firstName =
    metadata.first_name || (fullName ? fullName.split(" ")[0] : "");
  const lastName =
    metadata.last_name || (fullName ? fullName.split(" ").slice(1).join(" ") : "");
  const avatarUrl = metadata.avatar_url || "";
  const email = user?.email || "";

  return {
    user_id: user.id,
    email,
    full_name: (fullName || `${firstName} ${lastName}`.trim()) || null,
    avatar_url: avatarUrl,
  };
}

/**
 * Ensures a `profiles` row exists for the authenticated user, creating one
 * if missing (via client insert, falling back to `/api/sync-profile` if
 * blocked by RLS).
 *
 * @param {import("@supabase/supabase-js").SupabaseClient} supabase
 * @param {import("@supabase/supabase-js").User} user
 */
export async function ensureProfileForUser(supabase, user) {
  if (!user?.id) return null;

  try {
    const { data: existingProfile, error: selectError } = await supabase
      .from("profiles")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    if (selectError) {
      console.error("Error checking for existing profile:", selectError.message);
    } else if (existingProfile) {
      return existingProfile;
    }

    const payload = buildProfilePayload(user);
    const { data: newProfile, error: insertError } = await supabase
      .from("profiles")
      .insert(payload)
      .select()
      .single();

    if (!insertError && newProfile) {
      return newProfile;
    }

    // Handle race condition if another process/trigger inserted the row first
    if (insertError?.code === "23505") {
      const { data: racedProfile } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();
      if (racedProfile) return racedProfile;
    }

    if (insertError) {
      console.error("Error creating profile on client:", insertError.message);
    }

    // Fallback to server-side sync using authenticated cookies + service role
    const res = await fetch("/api/sync-profile", { method: "POST" });
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      console.error("Server profile sync failed:", errBody.error || res.statusText);
      return null;
    }

    const data = await res.json();
    return data.profile || null;
  } catch (error) {
    console.error("Error in ensureProfileForUser:", error);
    return null;
  }
}
