import cron from "node-cron";
import type { WebClient } from "@slack/web-api/dist/WebClient";
import { getServiceClient, ANNIVERSARY_BASE_BONUS, TIMEZONE } from "@kudoz/shared";
import { sendKudoz } from "../services/kudoz";
import { anniversaryCard } from "../utils/blocks";

const supabase = getServiceClient();

/**
 * Check for work anniversaries and award kudoz. Safe to call multiple times per day —
 * an idempotency guard skips users who already received their anniversary bonus today.
 */
export async function checkAnniversaries(client: WebClient, channelId: string): Promise<void> {
  console.log("[anniversary] Checking for work anniversaries");

  try {
    const today = new Date().toLocaleDateString("en-CA", {
      timeZone: TIMEZONE,
    });
    const monthDay = today.slice(5);
    const currentYear = parseInt(today.slice(0, 4), 10);

    const { data: users, error } = await supabase
      .from("users")
      .select("id, slack_id, display_name, start_date")
      .eq("is_active", true)
      .not("start_date", "is", null);

    if (error) {
      console.error("[anniversary] Query error:", error);
      return;
    }

    const anniversaryUsers = (users || []).filter((u: any) => {
      if (!u.start_date) return false;
      const startYear = parseInt(u.start_date.slice(0, 4), 10);
      return u.start_date.slice(5) === monthDay && currentYear > startYear;
    });

    if (anniversaryUsers.length === 0) {
      console.log("[anniversary] No anniversaries today");
      return;
    }

    for (const user of anniversaryUsers) {
      // Idempotency: check if anniversary kudoz already awarded today
      const { data: existing } = await supabase
        .from("transactions")
        .select("id")
        .eq("to_user_id", user.id)
        .eq("type", "anniversary")
        .gte("created_at", `${today}T00:00:00+00:00`)
        .limit(1);

      if (existing && existing.length > 0) {
        console.log(`[anniversary] Already awarded today for ${user.display_name}, skipping`);
        continue;
      }

      const startYear = parseInt(user.start_date.slice(0, 4), 10);
      const years = currentYear - startYear;
      const bonus = ANNIVERSARY_BASE_BONUS * years;

      const result = await sendKudoz(
        user.slack_id,
        [user.slack_id],
        bonus,
        `Happy ${years}-year anniversary ${user.display_name}!`,
        "anniversary"
      );

      if (result.error) {
        console.error(`[anniversary] Failed for ${user.display_name}:`, result.error);
        continue;
      }

      try {
        await client.chat.postMessage({
          channel: channelId,
          text: `Happy ${years}-year anniversary ${user.display_name}! The bank sent ${bonus} kudoz!`,
          blocks: anniversaryCard(user.slack_id, user.display_name, years, bonus),
        });
      } catch (err) {
        console.error(`[anniversary] Failed to post for ${user.display_name}:`, err);
      }

      console.log(`[anniversary] Sent ${bonus} kudoz to ${user.display_name} (${years} years)`);
    }
  } catch (err) {
    console.error("[anniversary] Unexpected error:", err);
  }
}

/**
 * Schedule anniversary check every day at 9am Paris time.
 */
export function startAnniversaryCron(client: WebClient, channelId: string): void {
  cron.schedule(
    "0 9 * * *",
    () => { checkAnniversaries(client, channelId); },
    { timezone: TIMEZONE }
  );
  console.log("[anniversary] Scheduled: 9am Europe/Paris");
}
