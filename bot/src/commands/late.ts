import type { App } from "@slack/bolt";
import { lateSchema, MIN_LATE_MINUTES, MAX_LATE_MINUTES } from "@kudoz/shared";
import { createLateReport } from "../services/late";
import { checkRateLimit } from "../middleware/rate-limit";
import { sanitizeInput, extractUserIds, stripMentions, parseLeadingNumber } from "../middleware/validate";
import { lateReportCard } from "../utils/blocks";
import { mention, mentionAll, formatMinutes } from "../utils/format";

const USAGE = `Usage: \`/late [1-60] @user1 @user2 meeting_name\``;

export function registerLateCommand(app: App): void {
  app.command("/late", async ({ command, ack, respond, client }) => {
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

    const rawText = sanitizeInput(command.text || "");
    if (!rawText) {
      await respond({ response_type: "ephemeral", text: USAGE });
      return;
    }

    // Parse minutes
    const parsed = parseLeadingNumber(rawText);
    if (!parsed) {
      await respond({ response_type: "ephemeral", text: `Could not parse minutes.\n${USAGE}` });
      return;
    }

    const [minutes, rest] = parsed;

    // Extract mentioned users
    const lateUserIds = extractUserIds(rest);
    if (lateUserIds.length === 0) {
      await respond({ response_type: "ephemeral", text: `No users mentioned.\n${USAGE}` });
      return;
    }

    // Meeting name is everything after mentions
    const meetingName = stripMentions(rest).trim();
    if (!meetingName) {
      await respond({ response_type: "ephemeral", text: `Please add the meeting name.\n${USAGE}` });
      return;
    }

    if (meetingName.length > 100) {
      await respond({ response_type: "ephemeral", text: `Meeting name too long (max 100 chars).\n${USAGE}` });
      return;
    }

    // Validate
    const validation = lateSchema.safeParse({
      minutes,
      lateUserIds,
      meetingName,
    });

    if (!validation.success) {
      const issues = validation.error.issues.map((i: { message: string }) => i.message).join(", ");
      await respond({ response_type: "ephemeral", text: `Invalid input: ${issues}\n${USAGE}` });
      return;
    }

    // Can't report yourself
    if (lateUserIds.includes(command.user_id)) {
      await respond({ response_type: "ephemeral", text: "You can't report yourself as late!" });
      return;
    }

    // Create late report (handles dedup internally)
    const result = await createLateReport(
      command.user_id,
      lateUserIds,
      minutes,
      meetingName
    );

    if (result.error) {
      const skippedInfo = result.skippedDuplicates.length > 0
        ? `\nSkipped: ${result.skippedDuplicates.map(mention).join(", ")} (already reported in the last 25 min)`
        : "";
      await respond({ response_type: "ephemeral", text: `${result.error}${skippedInfo}` });
      return;
    }

    // Report skipped duplicates
    if (result.skippedDuplicates.length > 0) {
      const skippedMentions = result.skippedDuplicates.map(mention).join(", ");
      await respond({
        response_type: "ephemeral",
        text: `Skipped ${skippedMentions} - already reported in the last 25 minutes.`,
      });
    }

    // Filter out skipped users for the public message
    const reportedUserIds = lateUserIds.filter(
      (id) => !result.skippedDuplicates.includes(id)
    );

    if (reportedUserIds.length === 0) return;

    // Post public shame message
    const channelId = process.env.KUDOZ_CHANNEL_ID;
    if (channelId) {
      try {
        await client.chat.postMessage({
          channel: channelId,
          text: `${mentionAll(reportedUserIds)} was ${formatMinutes(minutes)} late to ${meetingName}`,
          blocks: lateReportCard({
            reporterSlackId: command.user_id,
            lateUserSlackIds: reportedUserIds,
            minutes,
            meetingName,
          }),
        });
      } catch (err) {
        console.error("[/late] Failed to post to channel:", err);
      }
    }

    // Ephemeral confirmation
    await respond({
      response_type: "ephemeral",
      text: `Late report submitted for ${mentionAll(reportedUserIds)}.`,
    });
  });
}
