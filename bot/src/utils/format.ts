import { TIMEZONE } from "@kudoz/shared";

/**
 * Format a number as kudoz with emoji
 */
export function formatKudoz(amount: number): string {
  return `*${amount}* kudoz`;
}

/**
 * Format a Slack user mention from slack_id
 */
export function mention(slackId: string): string {
  return `<@${slackId}>`;
}

/**
 * Format multiple user mentions
 */
export function mentionAll(slackIds: string[]): string {
  if (slackIds.length === 1) return mention(slackIds[0]);
  const last = slackIds[slackIds.length - 1];
  const rest = slackIds.slice(0, -1);
  return `${rest.map(mention).join(", ")} and ${mention(last)}`;
}

/**
 * Format a date as "Jan 15, 2025"
 */
export function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/**
 * Format minutes as human-readable duration
 */
export function formatMinutes(minutes: number): string {
  if (minutes === 1) return "1 minute";
  return `${minutes} minutes`;
}

/**
 * Escape special characters for Slack mrkdwn
 */
export function escapeSlack(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/**
 * Get Paris timezone date string (YYYY-MM-DD)
 */
export function getParisDate(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: TIMEZONE });
}

/**
 * Get Paris timezone current hour
 */
export function getParisHour(): number {
  return parseInt(
    new Date().toLocaleString("en-US", {
      timeZone: TIMEZONE,
      hour: "numeric",
      hour12: false,
    }),
    10
  );
}
