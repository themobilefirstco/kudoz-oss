import type { App } from "@slack/bolt";
import { getUserBySlackId, getRemainingAllowance, getRecentTransactions } from "../services/kudoz";
import { checkRateLimit } from "../middleware/rate-limit";
import { bankCard } from "../utils/blocks";

export function registerBankCommand(app: App): void {
  app.command("/bank", async ({ command, ack, respond }) => {
    await ack();

    // Rate limit
    const rateCheck = checkRateLimit(command.user_id);
    if (!rateCheck.allowed) {
      await respond({
        response_type: "ephemeral",
        text: `Slow down! Try again in ${Math.ceil(rateCheck.retryAfterMs / 1000)}s.`,
      });
      return;
    }

    // Get user
    const user = await getUserBySlackId(command.user_id);
    if (!user) {
      await respond({
        response_type: "ephemeral",
        text: "You are not registered in the Kudoz system. Contact an admin.",
      });
      return;
    }

    try {
      const [remaining, transactions] = await Promise.all([
        getRemainingAllowance(command.user_id),
        getRecentTransactions(user.id, 5),
      ]);

      await respond({
        response_type: "ephemeral",
        blocks: bankCard({
          displayName: user.display_name,
          balance: user.balance,
          remainingToday: remaining,
          recentTransactions: transactions,
        }),
        text: `Balance: ${user.balance} kudoz | Today: ${remaining}/6 remaining`,
      });
    } catch (err) {
      console.error("[/bank] Error fetching data:", err);
      await respond({
        response_type: "ephemeral",
        text: "Something went wrong fetching your bank info. Try again.",
      });
    }
  });
}
