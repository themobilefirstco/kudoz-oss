import cron from "node-cron";
import type { WebClient } from "@slack/web-api/dist/WebClient";
import { getServiceClient, TIMEZONE } from "@kudoz/shared";
import { digestCard } from "../utils/blocks";

const supabase = getServiceClient();

interface LeaderboardEntry {
  display_name: string;
  total: number;
}

async function getDigestStats(
  sinceDays: number
): Promise<{
  topReceivers: LeaderboardEntry[];
  topGivers: LeaderboardEntry[];
  totalTransactions: number;
  totalKudoz: number;
}> {
  const since = new Date(Date.now() - sinceDays * 24 * 60 * 60 * 1000).toISOString();

  // Top receivers
  const { data: receiverRows } = await supabase
    .from("transactions")
    .select("to_user_id, amount")
    .gte("created_at", since)
    .in("type", ["give", "bank_give"]);

  // Top givers
  const { data: giverRows } = await supabase
    .from("transactions")
    .select("from_user_id, amount")
    .gte("created_at", since)
    .eq("type", "give")
    .not("from_user_id", "is", null);

  // Aggregate receivers
  const receiverMap = new Map<string, number>();
  for (const row of receiverRows || []) {
    const current = receiverMap.get(row.to_user_id) || 0;
    receiverMap.set(row.to_user_id, current + row.amount);
  }

  // Aggregate givers
  const giverMap = new Map<string, number>();
  for (const row of giverRows || []) {
    if (!row.from_user_id) continue;
    const current = giverMap.get(row.from_user_id) || 0;
    giverMap.set(row.from_user_id, current + row.amount);
  }

  // Resolve user names for top 5
  const topReceiverIds = [...receiverMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const topGiverIds = [...giverMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const allUserIds = [
    ...topReceiverIds.map(([id]) => id),
    ...topGiverIds.map(([id]) => id),
  ];

  const uniqueIds = [...new Set(allUserIds)];
  const nameMap = new Map<string, string>();

  if (uniqueIds.length > 0) {
    const { data: users } = await supabase
      .from("users")
      .select("id, display_name")
      .in("id", uniqueIds);

    for (const u of users || []) {
      nameMap.set(u.id, u.display_name);
    }
  }

  const topReceivers: LeaderboardEntry[] = topReceiverIds.map(([id, total]) => ({
    display_name: nameMap.get(id) || "Unknown",
    total,
  }));

  const topGivers: LeaderboardEntry[] = topGiverIds.map(([id, total]) => ({
    display_name: nameMap.get(id) || "Unknown",
    total,
  }));

  const totalTransactions = (receiverRows || []).length;
  const totalKudoz = (receiverRows || []).reduce((sum: number, r: any) => sum + r.amount, 0);

  return { topReceivers, topGivers, totalTransactions, totalKudoz };
}

async function sendDigestToAllUsers(
  client: WebClient,
  period: "weekly" | "monthly",
  sinceDays: number
): Promise<void> {
  const stats = await getDigestStats(sinceDays);

  if (stats.totalTransactions === 0) {
    console.log(`[cron:digest] No transactions in ${period} period, skipping`);
    return;
  }

  const blocks = digestCard({
    period,
    ...stats,
  });

  // Get all active users to DM them
  const { data: users } = await supabase
    .from("users")
    .select("slack_id")
    .eq("is_active", true);

  for (const user of users || []) {
    try {
      await client.chat.postMessage({
        channel: user.slack_id,
        text: `Your ${period} Kudoz digest is here!`,
        blocks,
      });
    } catch (err) {
      console.error(`[cron:digest] Failed to DM ${user.slack_id}:`, err);
    }
  }

  console.log(`[cron:digest] Sent ${period} digest to ${(users || []).length} users`);
}

/**
 * Weekly digest: Friday 6pm Paris
 * Monthly digest: 1st of every month at 9am Paris
 */
export function startDigestCron(client: WebClient): void {
  // Weekly: Friday at 18:00 Paris
  cron.schedule(
    "0 18 * * 5",
    async () => {
      console.log("[cron:digest] Running weekly digest");
      try {
        await sendDigestToAllUsers(client, "weekly", 7);
      } catch (err) {
        console.error("[cron:digest] Weekly digest error:", err);
      }
    },
    {
      timezone: TIMEZONE,
    }
  );

  // Monthly: 1st at 09:00 Paris
  cron.schedule(
    "0 9 1 * *",
    async () => {
      console.log("[cron:digest] Running monthly digest");
      try {
        await sendDigestToAllUsers(client, "monthly", 30);
      } catch (err) {
        console.error("[cron:digest] Monthly digest error:", err);
      }
    },
    {
      timezone: TIMEZONE,
    }
  );

  console.log("[cron:digest] Scheduled: weekly Fri 6pm + monthly 1st 9am Europe/Paris");
}
