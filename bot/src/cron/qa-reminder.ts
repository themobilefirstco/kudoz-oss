import cron from "node-cron";
import type { WebClient } from "@slack/web-api/dist/WebClient";
import { getServiceClient, TIMEZONE } from "@kudoz/shared";

const supabase = getServiceClient();

/**
 * DM all active QA starters every Thursday at 6pm Paris to remind them about QA.
 */
export function startQaReminderCron(client: WebClient): void {
  cron.schedule(
    "0 18 * * 4",
    async () => {
      try {
        const { data: qaStarters, error } = await supabase
          .from("users")
          .select("slack_id, display_name")
          .eq("is_qa_starter", true)
          .eq("is_active", true);

        if (error) {
          console.error("[cron:qa-reminder] Query error:", error);
          return;
        }

        if (!qaStarters || qaStarters.length === 0) {
          console.log("[cron:qa-reminder] No active QA starters found");
          return;
        }

        for (const user of qaStarters) {
          try {
            await client.chat.postMessage({
              channel: user.slack_id,
              text: `Hey ${user.display_name}! Friendly reminder: time to plan tomorrow's QA session. Use \`/qa start [2-5] description\` when you're ready!`,
            });
          } catch (err) {
            console.error(`[cron:qa-reminder] Failed to DM ${user.display_name}:`, err);
          }
        }

        console.log(`[cron:qa-reminder] Sent reminder to ${qaStarters.length} QA starter(s)`);
      } catch (err) {
        console.error("[cron:qa-reminder] Error:", err);
      }
    },
    { timezone: TIMEZONE }
  );

  console.log("[cron:qa-reminder] Scheduled: Thursday 6pm Europe/Paris");
}
