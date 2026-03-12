import type { App } from "@slack/bolt";
import { getServiceClient } from "@kudoz/shared";

const supabase = getServiceClient();

export function registerTeamJoinEvent(app: App): void {
  app.event("team_join", async ({ event, client }) => {
    try {
      const member = (event as any).user;
      if (!member || !member.id) {
        console.error("[team_join] No user in event payload");
        return;
      }

      const slackId = member.id;
      const profile = member.profile || {};
      const realName = member.real_name || profile.real_name || "Unknown";
      const displayName = profile.display_name || realName;
      const email = profile.email || null;
      const avatarUrl = profile.image_192 || profile.image_72 || null;

      // Check if user already exists
      const { data: existing } = await supabase
        .from("users")
        .select("id")
        .eq("slack_id", slackId)
        .single();

      if (existing) {
        console.log(`[team_join] User ${slackId} (${displayName}) already exists, skipping`);
        return;
      }

      // Create user
      const { error } = await supabase.from("users").insert({
        slack_id: slackId,
        slack_name: member.name || slackId,
        display_name: displayName,
        email,
        avatar_url: avatarUrl,
        balance: 0,
        is_admin: false,
        is_qa_starter: false,
        is_active: true,
      });

      if (error) {
        console.error(`[team_join] Failed to create user ${slackId}:`, error);
        return;
      }

      console.log(`[team_join] Created user ${slackId} (${displayName})`);

      // Send welcome DM
      try {
        await client.chat.postMessage({
          channel: slackId,
          text: `Welcome to the team! You've been added to the Kudoz system. Use \`/bank\` to check your balance, and \`/kudos\` to give kudoz to your teammates.`,
        });
      } catch (err) {
        console.error(`[team_join] Failed to send welcome DM to ${slackId}:`, err);
      }
    } catch (err) {
      console.error("[team_join] Unexpected error:", err);
    }
  });
}
