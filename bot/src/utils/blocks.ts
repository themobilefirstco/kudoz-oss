import type { KnownBlock } from "@slack/types";
import { formatKudoz, mention, mentionAll, formatMinutes, escapeSlack } from "./format";

// ─── Kudoz give card ────────────────────────────────────────────────

interface KudozCardParams {
  senderSlackId: string;
  senderAvatarUrl: string | null;
  senderName: string;
  recipientSlackIds: string[];
  totalAmount: number;
  perPersonAmount: number;
  description: string;
  qaActive: boolean;
  multiplier: number;
}

export function kudozGiveCard(params: KudozCardParams): KnownBlock[] {
  const {
    senderSlackId,
    senderAvatarUrl,
    senderName,
    recipientSlackIds,
    totalAmount,
    perPersonAmount,
    description,
    qaActive,
    multiplier,
  } = params;

  const isMultiple = recipientSlackIds.length > 1;
  const amountText = isMultiple
    ? `${formatKudoz(perPersonAmount)} each to ${mentionAll(recipientSlackIds)} (${formatKudoz(totalAmount)} total)`
    : `${formatKudoz(totalAmount)} to ${mentionAll(recipientSlackIds)}`;

  const blocks: KnownBlock[] = [
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: `${mention(senderSlackId)} gave ${amountText}`,
      },
      accessory: senderAvatarUrl
        ? {
            type: "image",
            image_url: senderAvatarUrl,
            alt_text: senderName,
          }
        : undefined,
    },
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: `> ${escapeSlack(description)}`,
      },
    },
  ];

  if (qaActive) {
    blocks.push({
      type: "context",
      elements: [
        {
          type: "mrkdwn",
          text: `*x${multiplier} QA Multiplier active!*`,
        },
      ],
    });
  }

  blocks.push({
    type: "divider",
  });

  return blocks;
}

// ─── Late report card ───────────────────────────────────────────────

interface LateCardParams {
  reporterSlackId: string;
  lateUserSlackIds: string[];
  minutes: number;
  meetingName: string;
}

export function lateReportCard(params: LateCardParams): KnownBlock[] {
  const { reporterSlackId, lateUserSlackIds, minutes, meetingName } = params;

  return [
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: `*${formatMinutes(minutes)} late!*`,
      },
    },
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: `${mentionAll(lateUserSlackIds)} was ${formatMinutes(minutes)} late to *${escapeSlack(meetingName)}*\nReported by ${mention(reporterSlackId)}`,
      },
    },
    {
      type: "divider",
    },
  ];
}

// ─── QA session announcement ────────────────────────────────────────

interface QaAnnouncementParams {
  starterSlackId: string;
  multiplier: number;
  description: string;
  endsAt: string;
}

export function qaAnnouncementCard(params: QaAnnouncementParams): KnownBlock[] {
  const { starterSlackId, multiplier, description, endsAt } = params;
  const endsDate = new Date(endsAt);
  const endsTimestamp = Math.floor(endsDate.getTime() / 1000);

  return [
    {
      type: "header",
      text: {
        type: "plain_text",
        text: `QA Session x${multiplier} Started!`,
        emoji: true,
      },
    },
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: `${mention(starterSlackId)} started a *x${multiplier}* QA session!\n\n> ${escapeSlack(description)}\n\nAll kudoz with QA-related descriptions will be multiplied by *${multiplier}*!`,
      },
    },
    {
      type: "context",
      elements: [
        {
          type: "mrkdwn",
          text: `Ends <!date^${endsTimestamp}^{time}|in 30 minutes>`,
        },
      ],
    },
    {
      type: "divider",
    },
  ];
}

// ─── Bank balance card (ephemeral) ──────────────────────────────────

interface BankCardParams {
  displayName: string;
  balance: number;
  remainingToday: number;
  recentTransactions: Array<{
    type: string;
    amount: number;
    description: string;
    created_at: string;
    from_name?: string;
    to_name?: string;
  }>;
}

export function bankCard(params: BankCardParams): KnownBlock[] {
  const { displayName, balance, remainingToday, recentTransactions } = params;

  const txLines = recentTransactions.length
    ? recentTransactions
        .map((tx) => {
          const date = new Date(tx.created_at).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
          });
          const sign = tx.type === "purchase" ? "-" : "+";
          return `${date} | ${sign}${tx.amount} | ${escapeSlack(tx.description)}`;
        })
        .join("\n")
    : "No recent transactions";

  return [
    {
      type: "header",
      text: {
        type: "plain_text",
        text: `${displayName}'s Kudoz Bank`,
        emoji: true,
      },
    },
    {
      type: "section",
      fields: [
        {
          type: "mrkdwn",
          text: `*Balance*\n${balance} kudoz`,
        },
        {
          type: "mrkdwn",
          text: `*Today's Allowance*\n${remainingToday} / 6 remaining`,
        },
      ],
    },
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: `*Last 5 transactions*\n\`\`\`\n${txLines}\n\`\`\``,
      },
    },
  ];
}

// ─── Birthday / Anniversary cards ───────────────────────────────────

export function birthdayCard(
  slackId: string,
  displayName: string,
  bonus: number
): KnownBlock[] {
  return [
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: `*Happy Birthday ${mention(slackId)}!* The bank sent you ${formatKudoz(bonus)}!`,
      },
    },
    {
      type: "divider",
    },
  ];
}

export function anniversaryCard(
  slackId: string,
  displayName: string,
  years: number,
  bonus: number
): KnownBlock[] {
  return [
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: `*Happy ${years}-year anniversary ${mention(slackId)}!* The bank sent you ${formatKudoz(bonus)}!`,
      },
    },
    {
      type: "divider",
    },
  ];
}

// ─── Digest blocks ──────────────────────────────────────────────────

interface DigestParams {
  period: "weekly" | "monthly";
  topReceivers: Array<{ display_name: string; total: number }>;
  topGivers: Array<{ display_name: string; total: number }>;
  totalTransactions: number;
  totalKudoz: number;
}

export function digestCard(params: DigestParams): KnownBlock[] {
  const { period, topReceivers, topGivers, totalTransactions, totalKudoz } = params;

  const receiversText = topReceivers.length
    ? topReceivers
        .map((r, i) => `${i + 1}. ${r.display_name} - ${r.total} kudoz`)
        .join("\n")
    : "No data";

  const giversText = topGivers.length
    ? topGivers
        .map((g, i) => `${i + 1}. ${g.display_name} - ${g.total} kudoz`)
        .join("\n")
    : "No data";

  return [
    {
      type: "header",
      text: {
        type: "plain_text",
        text: `${period === "weekly" ? "Weekly" : "Monthly"} Kudoz Digest`,
        emoji: true,
      },
    },
    {
      type: "section",
      fields: [
        {
          type: "mrkdwn",
          text: `*Total transactions*\n${totalTransactions}`,
        },
        {
          type: "mrkdwn",
          text: `*Total kudoz given*\n${totalKudoz}`,
        },
      ],
    },
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: `*Top Receivers*\n${receiversText}`,
      },
    },
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: `*Top Givers*\n${giversText}`,
      },
    },
    {
      type: "divider",
    },
  ];
}
