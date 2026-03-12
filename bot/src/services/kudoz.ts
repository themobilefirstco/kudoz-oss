import { getServiceClient, DAILY_ALLOWANCE, TIMEZONE } from "@kudoz/shared";
import type { User } from "@kudoz/shared";

const supabase = getServiceClient();

/**
 * Send kudoz via the send_kudoz RPC function.
 * Returns the RPC result (success or error).
 */
export async function sendKudoz(
  fromSlackId: string,
  toSlackIds: string[],
  totalAmount: number,
  description: string,
  type: "give" | "bank_give" | "birthday" | "anniversary" = "give"
): Promise<{
  success?: boolean;
  error?: string;
  from_name?: string;
  transactions?: Array<{
    to_slack_id: string;
    to_name: string;
    amount: number;
    multiplier: number;
  }>;
  multiplier?: number;
  qa_active?: boolean;
}> {
  const { data, error } = await supabase.rpc("send_kudoz", {
    p_from_slack_id: fromSlackId,
    p_to_slack_ids: toSlackIds,
    p_total_amount: totalAmount,
    p_description: description,
    p_type: type,
  });

  if (error) {
    console.error("[sendKudoz] RPC error:", error);
    return { error: error.message };
  }

  return data as any;
}

/**
 * Get a user's remaining daily allowance for today.
 */
export async function getRemainingAllowance(slackId: string): Promise<number> {
  try {
    const { data: user } = await supabase
      .from("users")
      .select("id")
      .eq("slack_id", slackId)
      .single();

    if (!user) return 0;

    const today = new Date()
      .toLocaleDateString("en-CA", { timeZone: TIMEZONE });

    const { data: allowance } = await supabase
      .from("daily_allowances")
      .select("remaining")
      .eq("user_id", user.id)
      .eq("date", today)
      .single();

    return allowance ? allowance.remaining : DAILY_ALLOWANCE;
  } catch (err) {
    console.error("[getRemainingAllowance] Error:", err);
    return DAILY_ALLOWANCE;
  }
}

/**
 * Get user by slack_id
 */
export async function getUserBySlackId(slackId: string): Promise<User | null> {
  try {
    const { data, error } = await supabase
      .from("users")
      .select("*")
      .eq("slack_id", slackId)
      .eq("is_active", true)
      .single();

    if (error || !data) return null;
    return data as User;
  } catch (err) {
    console.error("[getUserBySlackId] Error:", err);
    return null;
  }
}

/**
 * Get the last 5 transactions for a user (received or given)
 */
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function getRecentTransactions(
  userId: string,
  limit = 5
): Promise<
  Array<{
    type: string;
    amount: number;
    description: string;
    created_at: string;
    from_name?: string;
    to_name?: string;
  }>
> {
  try {
    if (!UUID_RE.test(userId)) return [];

    const { data, error } = await supabase
      .from("transactions")
      .select(
        `
        type,
        amount,
        description,
        created_at,
        from_user:users!transactions_from_user_id_fkey(display_name),
        to_user:users!transactions_to_user_id_fkey(display_name)
      `
      )
      .or(`from_user_id.eq.${userId},to_user_id.eq.${userId}`)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error || !data) return [];

    return data.map((tx: any) => ({
      type: tx.type,
      amount: tx.amount,
      description: tx.description,
      created_at: tx.created_at,
      from_name: tx.from_user?.display_name ?? "Bank",
      to_name: tx.to_user?.display_name,
    }));
  } catch (err) {
    console.error("[getRecentTransactions] Error:", err);
    return [];
  }
}

/**
 * Check if there is an active QA session right now
 */
export async function getActiveQaSession(): Promise<{
  id: string;
  multiplier: number;
  description: string;
  ends_at: string;
} | null> {
  try {
    const { data, error } = await supabase
      .from("qa_sessions")
      .select("id, multiplier, description, ends_at")
      .eq("is_active", true)
      .gt("ends_at", new Date().toISOString())
      .limit(1)
      .single();

    if (error || !data) return null;
    return data;
  } catch (err) {
    console.error("[getActiveQaSession] Error:", err);
    return null;
  }
}
