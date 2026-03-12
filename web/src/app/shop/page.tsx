import { createServiceClient } from "@/lib/supabase/service";
import { getUser } from "@/lib/user-auth";
import { ShopClient } from "./shop-client";

export const revalidate = 0;

export default async function ShopPage() {
  const supabase = createServiceClient();

  const [{ data: rewards }, { data: cagnotes }, currentUser] = await Promise.all([
    supabase
      .from("rewards")
      .select("*")
      .eq("is_active", true)
      .order("price", { ascending: true }),
    supabase
      .from("cagnotes")
      .select(
        `
        *,
        reward:rewards(*),
        creator:users!cagnotes_created_by_fkey(id, display_name),
        contributions:cagnote_contributions(
          id,
          amount,
          user:users(id, display_name)
        )
      `
      )
      .eq("status", "active"),
    getUser(),
  ]);

  const personalRewards = (rewards || []).filter(
    (r) => r.category === "personal"
  );
  const teamRewards = (rewards || []).filter((r) => r.category === "team");

  return (
    <ShopClient
      personalRewards={personalRewards}
      teamRewards={teamRewards}
      cagnotes={cagnotes || []}
      currentUser={currentUser ? { id: currentUser.id, display_name: currentUser.display_name, balance: currentUser.balance } : null}
    />
  );
}
