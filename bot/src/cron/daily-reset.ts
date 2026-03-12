import cron from "node-cron";
import { getServiceClient, DAILY_ALLOWANCE, TIMEZONE } from "@kudoz/shared";

const supabase = getServiceClient();

/**
 * Reset all daily allowances at midnight Europe/Paris.
 * We don't actually need to do anything - the send_kudoz RPC creates
 * a new allowance row per day automatically. But we can clean up
 * old rows to keep the table lean.
 */
export function startDailyResetCron(): void {
  // Every day at midnight Paris time
  cron.schedule(
    "0 0 * * *",
    async () => {
      console.log("[cron:daily-reset] Running daily allowance cleanup");

      try {
        // Delete allowance rows older than 7 days (they're no longer relevant)
        const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
          .toISOString()
          .split("T")[0];

        const { error, count } = await supabase
          .from("daily_allowances")
          .delete()
          .lt("date", sevenDaysAgo);

        if (error) {
          console.error("[cron:daily-reset] Cleanup error:", error);
          return;
        }

        console.log(`[cron:daily-reset] Cleaned up ${count ?? 0} old allowance rows`);
      } catch (err) {
        console.error("[cron:daily-reset] Unexpected error:", err);
      }
    },
    {
      timezone: TIMEZONE,
    }
  );

  console.log("[cron:daily-reset] Scheduled: midnight Europe/Paris");
}
