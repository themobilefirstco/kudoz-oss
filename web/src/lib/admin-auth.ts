import { cookies } from "next/headers";
import { createServiceClient } from "@/lib/supabase/service";

export async function isAdmin(): Promise<boolean> {
  const cookieStore = await cookies();

  // Check new magic-link auth (kudoz-user cookie = user UUID)
  const userId = cookieStore.get("kudoz-user")?.value;
  if (userId) {
    const supabase = createServiceClient();
    const { data } = await supabase
      .from("users")
      .select("is_admin")
      .eq("id", userId)
      .single();
    return data?.is_admin === true;
  }

  // Legacy fallback: password-based admin cookie
  const token = cookieStore.get("kudoz-admin");
  return token?.value === (process.env.ADMIN_SECRET || "secret");
}
