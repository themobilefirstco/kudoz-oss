import { createServiceClient } from "@/lib/supabase/service";
import { NextResponse } from "next/server";

export async function GET() {
  const supabase = createServiceClient();

  // Get start of current week (Monday)
  const now = new Date();
  const dayOfWeek = now.getDay();
  const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(now);
  monday.setDate(now.getDate() + mondayOffset);
  monday.setHours(0, 0, 0, 0);
  const weekStart = monday.toISOString();

  // Best givers this week (by total amount given)
  const { data: givers } = await supabase
    .from("transactions")
    .select(
      `
      from_user_id,
      from_user:users!transactions_from_user_id_fkey(id, display_name, avatar_url, slack_name)
    `
    )
    .gte("created_at", weekStart)
    .eq("type", "give")
    .not("from_user_id", "is", null);

  // Aggregate givers
  const giverMap = new Map<
    string,
    { user: Record<string, unknown>; total: number; count: number }
  >();
  for (const tx of givers || []) {
    const id = tx.from_user_id as string;
    const existing = giverMap.get(id);
    if (existing) {
      existing.total += 1;
      existing.count += 1;
    } else {
      giverMap.set(id, { user: tx.from_user as unknown as Record<string, unknown>, total: 1, count: 1 });
    }
  }
  const bestGivers = Array.from(giverMap.values())
    .sort((a, b) => b.total - a.total)
    .slice(0, 10);

  // Most received this week
  const { data: receivers } = await supabase
    .from("transactions")
    .select(
      `
      to_user_id,
      amount,
      to_user:users!transactions_to_user_id_fkey(id, display_name, avatar_url, slack_name)
    `
    )
    .gte("created_at", weekStart)
    .in("type", ["give", "bank_give"]);

  const receiverMap = new Map<
    string,
    { user: Record<string, unknown>; total: number; count: number }
  >();
  for (const tx of receivers || []) {
    const id = tx.to_user_id as string;
    const amt = (tx.amount as number) || 0;
    const existing = receiverMap.get(id);
    if (existing) {
      existing.total += amt;
      existing.count += 1;
    } else {
      receiverMap.set(id, { user: tx.to_user as unknown as Record<string, unknown>, total: amt, count: 1 });
    }
  }
  const mostReceived = Array.from(receiverMap.values())
    .sort((a, b) => b.total - a.total)
    .slice(0, 10);

  // Late leaderboard (all time)
  const { data: lateData } = await supabase
    .from("late_reports")
    .select(
      `
      late_user_id,
      minutes,
      late_user:users!late_reports_late_user_id_fkey(id, display_name, avatar_url, slack_name)
    `
    );

  const lateMap = new Map<
    string,
    { user: Record<string, unknown>; total_minutes: number; count: number }
  >();
  for (const lr of lateData || []) {
    const id = lr.late_user_id as string;
    const mins = (lr.minutes as number) || 0;
    const existing = lateMap.get(id);
    if (existing) {
      existing.total_minutes += mins;
      existing.count += 1;
    } else {
      lateMap.set(id, { user: lr.late_user as unknown as Record<string, unknown>, total_minutes: mins, count: 1 });
    }
  }
  const lateLeaderboard = Array.from(lateMap.values())
    .sort((a, b) => b.total_minutes - a.total_minutes)
    .slice(0, 10);

  return NextResponse.json({
    bestGivers,
    mostReceived,
    lateLeaderboard,
    weekStart,
  });
}
