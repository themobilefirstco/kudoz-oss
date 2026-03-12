import type { App } from "@slack/bolt";
import { getServiceClient } from "@kudoz/shared";

const supabase = getServiceClient();

const USAGE = `Usage: \`/invite-kudoz @user birthday:YYYY-MM-DD started:YYYY-MM-DD country:France\`\nDates are optional — you can set just one or both. Country is optional.`;

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function registerInviteKudozCommand(app: App): void {
  app.command("/invite-kudoz", async ({ command, ack, respond, client }) => {
    await ack();

    const text = (command.text || "").trim();
    if (!text) {
      await respond({ response_type: "ephemeral", text: USAGE });
      return;
    }

    // Extract mentioned user
    const mentionMatch = text.match(/<@(U[A-Z0-9]+)(?:\|[^>]*)?>/);
    if (!mentionMatch) {
      await respond({
        response_type: "ephemeral",
        text: `Please mention a user.\n${USAGE}`,
      });
      return;
    }

    const targetSlackId = mentionMatch[1];

    // Parse optional dates and country
    const birthdayMatch = text.match(/birthday:(\S+)/i);
    const startedMatch = text.match(/started:(\S+)/i);
    const countryMatch = text.match(/country:(\S+)/i);

    const birthday = birthdayMatch?.[1] || null;
    const startDate = startedMatch?.[1] || null;
    const country = countryMatch?.[1] || null;

    // Validate date formats
    if (birthday && !DATE_REGEX.test(birthday)) {
      await respond({
        response_type: "ephemeral",
        text: `Invalid birthday format. Use YYYY-MM-DD (e.g., 1990-05-15).\n${USAGE}`,
      });
      return;
    }

    if (startDate && !DATE_REGEX.test(startDate)) {
      await respond({
        response_type: "ephemeral",
        text: `Invalid started date format. Use YYYY-MM-DD (e.g., 2024-01-29).\n${USAGE}`,
      });
      return;
    }

    // Validate dates are real dates
    if (birthday && isNaN(new Date(birthday).getTime())) {
      await respond({
        response_type: "ephemeral",
        text: `Invalid birthday date. Check month/day values.\n${USAGE}`,
      });
      return;
    }

    if (startDate && isNaN(new Date(startDate).getTime())) {
      await respond({
        response_type: "ephemeral",
        text: `Invalid started date. Check month/day values.\n${USAGE}`,
      });
      return;
    }

    if (!birthday && !startDate && !country) {
      await respond({
        response_type: "ephemeral",
        text: `Please provide at least one field (birthday, started, or country).\n${USAGE}`,
      });
      return;
    }

    // Check if user already exists in DB
    const { data: existing } = await supabase
      .from("users")
      .select("id, display_name")
      .eq("slack_id", targetSlackId)
      .single();

    if (existing) {
      await respond({
        response_type: "ephemeral",
        text: `<@${targetSlackId}> already exists in Kudoz (${existing.display_name}). Their dates can be updated in the admin panel or DB directly.`,
      });
      return;
    }

    // Fetch Slack profile
    let slackProfile: {
      realName: string;
      displayName: string;
      email: string | null;
      avatarUrl: string | null;
      username: string;
    };

    try {
      const info = await client.users.info({ user: targetSlackId });
      const user = info.user;
      const profile = user?.profile;

      slackProfile = {
        realName: user?.real_name || profile?.real_name || "Unknown",
        displayName: profile?.display_name || user?.real_name || "Unknown",
        email: profile?.email || null,
        avatarUrl: profile?.image_192 || profile?.image_72 || null,
        username: user?.name || targetSlackId,
      };
    } catch (err) {
      console.error("[invite-kudoz] Failed to fetch Slack profile:", err);
      await respond({
        response_type: "ephemeral",
        text: `Failed to fetch Slack profile for <@${targetSlackId}>. Make sure they're in the workspace.`,
      });
      return;
    }

    // Create user in DB
    const { error: insertError } = await supabase.from("users").insert({
      slack_id: targetSlackId,
      slack_name: slackProfile.username,
      display_name: slackProfile.displayName,
      email: slackProfile.email,
      avatar_url: slackProfile.avatarUrl,
      birthday: birthday,
      start_date: startDate,
      country: country,
      balance: 0,
      is_admin: false,
      is_qa_starter: false,
      is_active: true,
    });

    if (insertError) {
      console.error("[invite-kudoz] DB insert error:", insertError);
      await respond({
        response_type: "ephemeral",
        text: `Failed to create user: ${insertError.message}`,
      });
      return;
    }

    // Build confirmation message
    const details: string[] = [];
    if (birthday) details.push(`Birthday: ${birthday}`);
    if (startDate) details.push(`Start date: ${startDate}`);
    if (country) details.push(`Country: ${country}`);

    await respond({
      response_type: "ephemeral",
      text: `Added <@${targetSlackId}> (${slackProfile.displayName}) to Kudoz!\n${details.join(" | ")}`,
    });

    console.log(
      `[invite-kudoz] Created user ${targetSlackId} (${slackProfile.displayName}) — birthday: ${birthday}, start_date: ${startDate}, country: ${country}`
    );
  });
}
