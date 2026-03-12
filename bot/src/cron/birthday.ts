import cron from "node-cron";
import type { WebClient } from "@slack/web-api/dist/WebClient";
import { getServiceClient, BIRTHDAY_BONUS, TIMEZONE } from "@kudoz/shared";
import { sendKudoz } from "../services/kudoz";
import { birthdayCard } from "../utils/blocks";

const supabase = getServiceClient();

/**
 * Check for birthdays and award kudoz. Safe to call multiple times per day —
 * an idempotency guard skips users who already received their birthday bonus today.
 */
export async function checkBirthdays(client: WebClient, channelId: string): Promise<void> {
  console.log("[birthday] Checking for birthdays");

  try {
    const today = new Date().toLocaleDateString("en-CA", {
      timeZone: TIMEZONE,
    });
    const monthDay = today.slice(5); // "MM-DD"

    const { data: users, error } = await supabase
      .from("users")
      .select("id, slack_id, display_name, birthday")
      .eq("is_active", true)
      .not("birthday", "is", null);

    if (error) {
      console.error("[birthday] Query error:", error);
      return;
    }

    const birthdayUsers = (users || []).filter((u: any) => {
      if (!u.birthday) return false;
      return u.birthday.slice(5) === monthDay;
    });

    if (birthdayUsers.length === 0) {
      console.log("[birthday] No birthdays today");
      return;
    }

    for (const user of birthdayUsers) {
      // Idempotency: check if birthday kudoz already awarded today
      const { data: existing } = await supabase
        .from("transactions")
        .select("id")
        .eq("to_user_id", user.id)
        .eq("type", "birthday")
        .gte("created_at", `${today}T00:00:00+00:00`)
        .limit(1);

      if (existing && existing.length > 0) {
        console.log(`[birthday] Already awarded today for ${user.display_name}, skipping`);
        continue;
      }

      const result = await sendKudoz(
        user.slack_id,
        [user.slack_id],
        BIRTHDAY_BONUS,
        `Happy Birthday ${user.display_name}!`,
        "birthday"
      );

      if (result.error) {
        console.error(`[birthday] Failed for ${user.display_name}:`, result.error);
        continue;
      }

      try {
        await client.chat.postMessage({
          channel: channelId,
          text: `Happy Birthday ${user.display_name}! The bank sent ${BIRTHDAY_BONUS} kudoz!`,
          blocks: birthdayCard(user.slack_id, user.display_name, BIRTHDAY_BONUS),
        });
      } catch (err) {
        console.error(`[birthday] Failed to post for ${user.display_name}:`, err);
      }

      console.log(`[birthday] Sent ${BIRTHDAY_BONUS} kudoz to ${user.display_name}`);
    }
  } catch (err) {
    console.error("[birthday] Unexpected error:", err);
  }
}

/**
 * Schedule birthday check every day at 9am Paris time.
 */
export function startBirthdayCron(client: WebClient, channelId: string): void {
  cron.schedule(
    "0 9 * * *",
    () => { checkBirthdays(client, channelId); },
    { timezone: TIMEZONE }
  );
  console.log("[birthday] Scheduled: 9am Europe/Paris");
}
