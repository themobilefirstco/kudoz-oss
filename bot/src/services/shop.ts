import { getServiceClient } from "@kudoz/shared";
import type { Reward } from "@kudoz/shared";

const supabase = getServiceClient();

/**
 * Purchase a reward via the purchase_reward RPC function.
 */
export async function purchaseReward(
  userSlackId: string,
  rewardId: string
): Promise<{
  success?: boolean;
  error?: string;
  user_name?: string;
  reward_name?: string;
  amount?: number;
  remaining_balance?: number;
}> {
  const { data, error } = await supabase.rpc("purchase_reward", {
    p_user_slack_id: userSlackId,
    p_reward_id: rewardId,
  });

  if (error) {
    console.error("[purchaseReward] RPC error:", error);
    return { error: error.message };
  }

  return data as any;
}

/**
 * Get all active rewards
 */
export async function getActiveRewards(): Promise<Reward[]> {
  const { data, error } = await supabase
    .from("rewards")
    .select("*")
    .eq("is_active", true)
    .order("price", { ascending: true });

  if (error || !data) return [];
  return data as Reward[];
}

/**
 * Contribute to a cagnote via the contribute_cagnote RPC function.
 */
export async function contributeToCagnote(
  userSlackId: string,
  cagnoteId: string,
  amount: number
): Promise<{
  success?: boolean;
  error?: string;
  amount?: number;
  new_total?: number;
  goal?: number;
  remaining_balance?: number;
}> {
  const { data, error } = await supabase.rpc("contribute_cagnote", {
    p_user_slack_id: userSlackId,
    p_cagnote_id: cagnoteId,
    p_amount: amount,
  });

  if (error) {
    console.error("[contributeToCagnote] RPC error:", error);
    return { error: error.message };
  }

  return data as any;
}
