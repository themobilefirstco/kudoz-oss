import { createServiceClient } from "@/lib/supabase/service";
import { FeedClient } from "./feed-client";

export const revalidate = 0;

export default async function Home() {
  const supabase = createServiceClient();

  const [{ data: transactions }, { data: users }, { data: qaSession }] =
    await Promise.all([
      supabase
        .from("transactions")
        .select(
          `
        *,
        from_user:users!transactions_from_user_id_fkey(id, display_name, avatar_url, slack_name),
        to_user:users!transactions_to_user_id_fkey(id, display_name, avatar_url, slack_name)
      `
        )
        .order("created_at", { ascending: false })
        .limit(500),
      supabase
        .from("users")
        .select("balance")
        .eq("is_active", true),
      supabase
        .from("qa_sessions")
        .select("*")
        .eq("is_active", true)
        .gt("ends_at", new Date().toISOString())
        .limit(1)
        .maybeSingle(),
    ]);

  const totalBalance = (users || []).reduce(
    (sum, u) => sum + (u.balance || 0),
    0
  );
  const totalUsers = (users || []).length;

  return (
    <FeedClient
      initialTransactions={transactions || []}
      totalBalance={totalBalance}
      totalUsers={totalUsers}
      activeQa={qaSession}
    />
  );
}
