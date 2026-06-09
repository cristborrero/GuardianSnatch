"use server";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

/**
 * Mark the current user's profile as onboarded.
 */
export async function completeOnboarding() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Not authenticated");
  }

  // Bypass typed client (PostGIS geography columns break type inference)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await (supabase as any)
    .from("profiles")
    .update({ onboarded: true })
    .eq("id", user.id);

  if (error) throw error;

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/onboarding");

  return { success: true };
}
