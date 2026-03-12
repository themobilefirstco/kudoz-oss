import { App } from "@slack/bolt";
import { cleanupRateLimits } from "./middleware/rate-limit";

// ─── Commands ───────────────────────────────────────────────────────
import { registerGiveCommand } from "./commands/give";
import { registerLateCommand } from "./commands/late";
import { registerQaCommand } from "./commands/qa";
import { registerBankCommand } from "./commands/bank";
import { registerInviteKudozCommand } from "./commands/invite-kudoz";

// ─── Events ─────────────────────────────────────────────────────────
import { registerTeamJoinEvent } from "./events/team-join";

// ─── Cron jobs ──────────────────────────────────────────────────────
import { startDailyResetCron } from "./cron/daily-reset";
import { startBirthdayCron, checkBirthdays } from "./cron/birthday";
import { startAnniversaryCron, checkAnniversaries } from "./cron/anniversary";
import { startDigestCron } from "./cron/digest";
import { startQaReminderCron } from "./cron/qa-reminder";
import { startYearlyResetCron } from "./cron/yearly-reset";

// ─── Validate env ───────────────────────────────────────────────────
const requiredEnv = [
  "SLACK_BOT_TOKEN",
  "SLACK_APP_TOKEN",
  "SLACK_SIGNING_SECRET",
  "SUPABASE_URL",
  "SUPABASE_SERVICE_ROLE_KEY",
  "KUDOZ_CHANNEL_ID",
] as const;

for (const key of requiredEnv) {
  if (!process.env[key]) {
    console.error(`Missing required env var: ${key}`);
    process.exit(1);
  }
}

// ─── Create Bolt app with Socket Mode ───────────────────────────────
const app = new App({
  token: process.env.SLACK_BOT_TOKEN!,
  appToken: process.env.SLACK_APP_TOKEN!,
  signingSecret: process.env.SLACK_SIGNING_SECRET!,
  socketMode: true,
});

// ─── Register command handlers ──────────────────────────────────────
registerGiveCommand(app);
registerLateCommand(app);
registerQaCommand(app);
registerBankCommand(app);
registerInviteKudozCommand(app);

// ─── Register event listeners ───────────────────────────────────────
registerTeamJoinEvent(app);

// ─── Start cron jobs ────────────────────────────────────────────────
const channelId = process.env.KUDOZ_CHANNEL_ID!;
const webClient = app.client;

startDailyResetCron();
startBirthdayCron(webClient, channelId);
startAnniversaryCron(webClient, channelId);
startDigestCron(webClient);
startQaReminderCron(webClient);
startYearlyResetCron(webClient, channelId);

// ─── Rate limit cleanup every 5 minutes ─────────────────────────────
setInterval(cleanupRateLimits, 5 * 60 * 1000);

// ─── Graceful shutdown ───────────────────────────────────────────────
function shutdown(signal: string) {
  console.log(`\n[${signal}] Shutting down Kudoz bot...`);
  app.stop().then(() => {
    console.log("Kudoz bot stopped cleanly");
    process.exit(0);
  });
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

// ─── Start ──────────────────────────────────────────────────────────
(async () => {
  await app.start();
  console.log("Kudoz bot started");

  // Catch up on any missed birthday/anniversary events from today
  console.log("[startup] Running birthday & anniversary catch-up check");
  await Promise.all([
    checkBirthdays(webClient, channelId),
    checkAnniversaries(webClient, channelId),
  ]);
  console.log("[startup] Catch-up check complete");
})();
