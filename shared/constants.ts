export const DAILY_ALLOWANCE = 6;
export const MAX_PER_GIVE = 6;
export const MIN_PER_GIVE = 1;
export const MAX_LATE_MINUTES = 60;
export const MIN_LATE_MINUTES = 1;
export const LATE_DEDUP_WINDOW_MINUTES = 25;
export const QA_MIN_MULTIPLIER = 2;
export const QA_MAX_MULTIPLIER = 5;
export const QA_DURATION_MINUTES = 30;
export const RATE_LIMIT_WINDOW_MS = 60_000;
export const RATE_LIMIT_MAX_COMMANDS = 20;
export const BIRTHDAY_BONUS = 50;
export const ANNIVERSARY_BASE_BONUS = 500;
export const CAGNOTE_DEADLINE_MONTHS = 6;

/** Known office countries — customize for your team */
export const COUNTRIES = [
  "Argentina",
  "France",
  "US",
] as const;

/** Canonical timezone for all cron jobs and date calculations */
export const TIMEZONE = "Europe/Paris";

/** Slack usernames (lowercase) with admin privileges in the bot */
export const ADMINS = ["admin1", "admin2"];

/** Slack usernames (lowercase) allowed to start QA sessions */
export const QA_STARTERS = ["qa-lead1", "qa-lead2"];
