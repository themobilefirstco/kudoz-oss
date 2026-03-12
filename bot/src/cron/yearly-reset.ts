import cron from "node-cron";
import type { WebClient } from "@slack/web-api/dist/WebClient";
import { getServiceClient, TIMEZONE } from "@kudoz/shared";

const supabase = getServiceClient();

/**
 * Reset ALL user balances to 0 on December 31st at 23:59 Paris time.
 * This is the annual reset - everyone starts fresh on Jan 1st.
 */
export function startYearlyResetCron(client: WebClient, channelId: string): void {
  cron.schedule(
    "59 23 31 12 *",
    async () => {
      console.log("[cron:yearly-reset] Running yearly balance reset");

      try {
        // Reset all balances to 0
        const { error, count } = await supabase
          .from("users")
          .update({ balance: 0, updated_at: new Date().toISOString() })
          .eq("is_active", true)
          .gt("balance", 0);

        if (error) {
          console.error("[cron:yearly-reset] Update error:", error);
          return;
        }

        console.log(`[cron:yearly-reset] Reset ${count ?? 0} user balances to 0`);

        // Delete all daily allowance rows
        const { error: allowanceError } = await supabase
          .from("daily_allowances")
          .delete()
          .gte("date", "2000-01-01"); // delete all

        if (allowanceError) {
          console.error("[cron:yearly-reset] Allowance cleanup error:", allowanceError);
        }

        // Post announcement
        if (channelId) {
          try {
            await client.chat.postMessage({
              channel: channelId,
              text: `All kudoz balances have been reset to 0. Happy New Year! A fresh start for everyone.`,
            });
          } catch (err) {
            console.error("[cron:yearly-reset] Failed to post announcement:", err);
          }
        }
      } catch (err) {
        console.error("[cron:yearly-reset] Unexpected error:", err);
      }
    },
    {
      timezone: TIMEZONE,
    }
  );

  console.log("[cron:yearly-reset] Scheduled: Dec 31 23:59 Europe/Paris");
}
