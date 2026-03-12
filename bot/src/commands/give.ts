import type { App } from "@slack/bolt";
import { giveSchema, MIN_PER_GIVE, MAX_PER_GIVE } from "@kudoz/shared";
import { sendKudoz, getUserBySlackId } from "../services/kudoz";
import { checkRateLimit } from "../middleware/rate-limit";
import { sanitizeInput, extractUserIds, stripMentions, extractNumber } from "../middleware/validate";
import { kudozGiveCard } from "../utils/blocks";

const USAGE = `Usage: \`/give [1-6] @user description\` or \`/give @user [1-6] description\`\nAmount is split across recipients.`;

export function registerGiveCommand(app: App): void {
  app.command("/give", async ({ command, ack, respond, client }) => {
    await ack();

    // Rate limit check
    const rateCheck = checkRateLimit(command.user_id);
    if (!rateCheck.allowed) {
      await respond({
        response_type: "ephemeral",
        text: `Slow down! Try again in ${Math.ceil(rateCheck.retryAfterMs / 1000)}s.`,
      });
      return;
    }

    const rawText = sanitizeInput(command.text || "");
    if (!rawText) {
      await respond({ response_type: "ephemeral", text: USAGE });
      return;
    }

    // Extract user mentions from full text (order-independent)
    const recipientIds = extractUserIds(rawText);
    if (recipientIds.length === 0) {
      await respond({ response_type: "ephemeral", text: `No recipients mentioned.\n${USAGE}` });
      return;
    }

    // Strip mentions, then extract number from remaining text
    const textWithoutMentions = stripMentions(rawText);
    const parsed = extractNumber(textWithoutMentions);
    if (!parsed) {
      await respond({ response_type: "ephemeral", text: `Could not parse amount.\n${USAGE}` });
      return;
    }

    const [amount, description] = parsed;
    if (!description) {
      await respond({ response_type: "ephemeral", text: `Please add a description.\n${USAGE}` });
      return;
    }

    // Validate with schema
    const validation = giveSchema.safeParse({
      amount,
      recipientIds,
      description,
    });

    if (!validation.success) {
      const issues = validation.error.issues.map((i: { message: string }) => i.message).join(", ");
      await respond({ response_type: "ephemeral", text: `Invalid input: ${issues}\n${USAGE}` });
      return;
    }

    // Check amount is divisible across recipients
    if (recipientIds.length > 1 && amount < recipientIds.length) {
      await respond({
        response_type: "ephemeral",
        text: `Can't split ${amount} kudoz across ${recipientIds.length} people — each person would get 0.\n${USAGE}`,
      });
      return;
    }

    // Self-send check
    if (recipientIds.includes(command.user_id)) {
      await respond({ response_type: "ephemeral", text: "You can't give kudoz to yourself!" });
      return;
    }

    // Call the RPC
    const result = await sendKudoz(
      command.user_id,
      recipientIds,
      amount,
      description
    );

    if (result.error) {
      await respond({ response_type: "ephemeral", text: result.error });
      return;
    }

    // Get sender info for the card
    const sender = await getUserBySlackId(command.user_id);
    const senderName = sender?.display_name ?? command.user_name;
    const senderAvatar = sender?.avatar_url ?? null;

    // Calculate total amount with multiplier
    const totalWithMultiplier = (result.transactions ?? []).reduce(
      (sum, tx) => sum + tx.amount,
      0
    );

    // Build display text
    const isMultiple = recipientIds.length > 1;
    const recipientMentions = recipientIds.map((id) => `<@${id}>`).join(", ");
    const perPersonAmount = isMultiple
      ? totalWithMultiplier / recipientIds.length
      : totalWithMultiplier;
    const fallbackText = isMultiple
      ? `${senderName} gave ${perPersonAmount} kudoz each to ${recipientMentions} (${totalWithMultiplier} total)`
      : `${senderName} gave ${totalWithMultiplier} kudoz to ${recipientMentions}`;

    // Post public message to kudoz channel
    const channelId = process.env.KUDOZ_CHANNEL_ID;
    if (channelId) {
      try {
        await client.chat.postMessage({
          channel: channelId,
          text: fallbackText,
          blocks: kudozGiveCard({
            senderSlackId: command.user_id,
            senderAvatarUrl: senderAvatar,
            senderName,
            recipientSlackIds: recipientIds,
            totalAmount: totalWithMultiplier,
            perPersonAmount,
            description,
            qaActive: result.qa_active ?? false,
            multiplier: result.multiplier ?? 1,
          }),
        });
      } catch (err) {
        console.error("[/kudos] Failed to post to channel:", err);
      }
    }

    // Ephemeral confirmation to sender
    const recipientNames = (result.transactions ?? [])
      .map((tx) => `${tx.to_name} (${tx.amount})`)
      .join(", ");

    await respond({
      response_type: "ephemeral",
      text: `Sent! ${recipientNames} — "${description}"${result.qa_active ? ` (x${result.multiplier} QA bonus!)` : ""}`,
    });
  });
}
