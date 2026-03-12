import { createServiceClient } from "@/lib/supabase/service";
import { BanksClient } from "./banks-client";

export const revalidate = 0;

export default async function BanksPage() {
  const supabase = createServiceClient();

  // Get start of current week (Monday)
  const now = new Date();
  const dayOfWeek = now.getDay();
  const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(now);
  monday.setDate(now.getDate() + mondayOffset);
  monday.setHours(0, 0, 0, 0);
  const weekStart = monday.toISOString();

  const [
    { data: users },
    { data: weeklyTransactions },
    { data: allTransactions },
    { data: lateReports },
  ] = await Promise.all([
    supabase
      .from("users")
      .select("*")
      .eq("is_active", true)
      .order("balance", { ascending: false }),
    supabase
      .from("transactions")
      .select(
        `
        from_user_id,
        to_user_id,
        amount,
        type,
        from_user:users!transactions_from_user_id_fkey(id, display_name, avatar_url),
        to_user:users!transactions_to_user_id_fkey(id, display_name, avatar_url)
      `
      )
      .gte("created_at", weekStart)
      .in("type", ["give", "bank_give"]),
    // All-time transactions for leaderboard
    supabase
      .from("transactions")
      .select(
        `
        from_user_id,
        to_user_id,
        amount,
        type,
        from_user:users!transactions_from_user_id_fkey(id, display_name, avatar_url),
        to_user:users!transactions_to_user_id_fkey(id, display_name, avatar_url)
      `
      )
      .in("type", ["give", "bank_give"]),
    supabase.from("late_reports").select(
      `
        late_user_id,
        minutes,
        late_user:users!late_reports_late_user_id_fkey(id, display_name, avatar_url)
      `
    ),
  ]);

  function aggregateGivers(txs: typeof weeklyTransactions) {
    const giverMap = new Map<string, { name: string; avatar: string | null; total: number }>();
    for (const tx of txs || []) {
      if (!tx.from_user_id || tx.type !== "give") continue;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const u = tx.from_user as any;
      if (!u) continue;
      const existing = giverMap.get(u.id);
      if (existing) {
        existing.total += 1;
      } else {
        giverMap.set(u.id, { name: u.display_name, avatar: u.avatar_url, total: 1 });
      }
    }
    return Array.from(giverMap.entries())
      .map(([id, data]) => ({ id, ...data }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 10);
  }

  function aggregateReceivers(txs: typeof weeklyTransactions) {
    const receiverMap = new Map<string, { name: string; avatar: string | null; total: number }>();
    for (const tx of txs || []) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const u = tx.to_user as any;
      if (!u) continue;
      const existing = receiverMap.get(u.id);
      if (existing) {
        existing.total += (tx.amount as number) || 0;
      } else {
        receiverMap.set(u.id, { name: u.display_name, avatar: u.avatar_url, total: (tx.amount as number) || 0 });
      }
    }
    return Array.from(receiverMap.entries())
      .map(([id, data]) => ({ id, ...data }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 10);
  }

  const bestGivers = aggregateGivers(weeklyTransactions);
  const mostReceived = aggregateReceivers(weeklyTransactions);
  const allTimeBestGivers = aggregateGivers(allTransactions);
  const allTimeMostReceived = aggregateReceivers(allTransactions);

  // Aggregate late
  const lateMap = new Map<string, { name: string; avatar: string | null; total_minutes: number; count: number }>();
  for (const lr of lateReports || []) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const u = lr.late_user as any;
    if (!u) continue;
    const existing = lateMap.get(u.id);
    if (existing) {
      existing.total_minutes += (lr.minutes as number) || 0;
      existing.count += 1;
    } else {
      lateMap.set(u.id, { name: u.display_name, avatar: u.avatar_url, total_minutes: (lr.minutes as number) || 0, count: 1 });
    }
  }
  const lateLeaderboard = Array.from(lateMap.entries())
    .map(([id, data]) => ({ id, ...data }))
    .sort((a, b) => b.total_minutes - a.total_minutes)
    .slice(0, 10);

  const totalTransactionsAllTime = (allTransactions || []).length;

  return (
    <BanksClient
      users={users || []}
      bestGivers={bestGivers}
      mostReceived={mostReceived}
      allTimeBestGivers={allTimeBestGivers}
      allTimeMostReceived={allTimeMostReceived}
      lateLeaderboard={lateLeaderboard}
      totalTransactionsAllTime={totalTransactionsAllTime}
    />
  );
}
