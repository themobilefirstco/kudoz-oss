import type { App } from "@slack/bolt";
import { qaStartSchema, QA_DURATION_MINUTES, QA_MIN_MULTIPLIER, QA_MAX_MULTIPLIER } from "@kudoz/shared";
import { getServiceClient } from "@kudoz/shared";
import { checkRateLimit } from "../middleware/rate-limit";
import { sanitizeInput } from "../middleware/validate";
import { qaAnnouncementCard } from "../utils/blocks";

const supabase = getServiceClient();

const USAGE = `Usage: \`/qa start [2-5] description\`\nStarts a ${QA_DURATION_MINUTES}-minute QA session with a kudoz multiplier.`;

export function registerQaCommand(app: App): void {
  app.command("/qa", async ({ command, ack, respond, client }) => {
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

    // Parse "start [multiplier] [description]"
    const match = rawText.match(/^start\s+(\d+)\s+(.+)/is);
    if (!match) {
      await respond({ response_type: "ephemeral", text: USAGE });
      return;
    }

    const multiplier = parseInt(match[1], 10);
    const description = match[2].trim();

    // Validate
    const validation = qaStartSchema.safeParse({ multiplier, description });
    if (!validation.success) {
      const issues = validation.error.issues.map((i: { message: string }) => i.message).join(", ");
      await respond({ response_type: "ephemeral", text: `Invalid input: ${issues}\n${USAGE}` });
      return;
    }

    // Check if user is authorized (is_qa_starter in DB)
    const { data: user } = await supabase
      .from("users")
      .select("id, is_qa_starter, display_name")
      .eq("slack_id", command.user_id)
      .eq("is_active", true)
      .single();

    if (!user) {
      await respond({ response_type: "ephemeral", text: "You are not registered in the Kudoz system." });
      return;
    }

    if (!user.is_qa_starter) {
      await respond({ response_type: "ephemeral", text: "You don't have permission to start QA sessions." });
      return;
    }

    // Check no active session already
    const { data: activeSession } = await supabase
      .from("qa_sessions")
      .select("id")
      .eq("is_active", true)
      .gt("ends_at", new Date().toISOString())
      .limit(1)
      .single();

    if (activeSession) {
      await respond({ response_type: "ephemeral", text: "A QA session is already active. Wait for it to end." });
      return;
    }

    // Create the session
    const endsAt = new Date(Date.now() + QA_DURATION_MINUTES * 60 * 1000).toISOString();

    const { data: session, error } = await supabase
      .from("qa_sessions")
      .insert({
        started_by: user.id,
        multiplier,
        description,
        is_active: true,
        ends_at: endsAt,
      })
      .select("id, started_at, ends_at")
      .single();

    if (error || !session) {
      console.error("[/qa] Insert error:", error);
      await respond({ response_type: "ephemeral", text: "Failed to create QA session. Please try again." });
      return;
    }

    // Post announcement to channel
    const channelId = process.env.KUDOZ_CHANNEL_ID;
    if (channelId) {
      try {
        await client.chat.postMessage({
          channel: channelId,
          text: `QA Session x${multiplier} started by <@${command.user_id}>! All QA-related kudoz are multiplied for ${QA_DURATION_MINUTES} minutes.`,
          blocks: qaAnnouncementCard({
            starterSlackId: command.user_id,
            multiplier,
            description,
            endsAt,
          }),
        });
      } catch (err) {
        console.error("[/qa] Failed to post announcement:", err);
      }
    }

    // Auto-stop after duration
    setTimeout(async () => {
      try {
        await supabase
          .from("qa_sessions")
          .update({ is_active: false })
          .eq("id", session.id);

        if (channelId) {
          await client.chat.postMessage({
            channel: channelId,
            text: `QA Session x${multiplier} has ended! Kudoz are back to normal.`,
          });
        }

        console.log(`[QA] Session ${session.id} auto-stopped`);
      } catch (err) {
        console.error("[QA] Auto-stop error:", err);
      }
    }, QA_DURATION_MINUTES * 60 * 1000);

    await respond({
      response_type: "ephemeral",
      text: `QA session started! x${multiplier} multiplier for ${QA_DURATION_MINUTES} minutes.`,
    });
  });
}
