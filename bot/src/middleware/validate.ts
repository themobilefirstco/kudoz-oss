/**
 * Input sanitization middleware.
 * Strips control characters, excess whitespace, and limits length.
 */

const MAX_INPUT_LENGTH = 1000;

/**
 * Sanitize raw command text from Slack
 */
export function sanitizeInput(text: string): string {
  return (
    text
      // Remove zero-width characters and other invisible unicode
      .replace(/[\u200B-\u200D\uFEFF\u00AD\u00A0]/g, " ")
      // Remove control characters except newlines
      .replace(/[\x00-\x09\x0B\x0C\x0E-\x1F\x7F]/g, "")
      // Collapse multiple spaces into one
      .replace(/  +/g, " ")
      // Trim
      .trim()
      // Limit length
      .slice(0, MAX_INPUT_LENGTH)
  );
}

/**
 * Extract Slack user IDs from mentions like <@U12345> or <@U12345|username>
 */
export function extractUserIds(text: string): string[] {
  const matches = text.matchAll(/<@(U[A-Z0-9]+)(?:\|[^>]*)?>/g);
  const ids: string[] = [];
  for (const match of matches) {
    if (!ids.includes(match[1])) {
      ids.push(match[1]);
    }
  }
  return ids;
}

/**
 * Parse the command text after removing user mentions.
 * Returns the text with mentions stripped out.
 */
export function stripMentions(text: string): string {
  return text.replace(/<@U[A-Z0-9]+(?:\|[^>]*)?>/g, "").trim();
}

/**
 * Parse a number from the beginning of a string.
 * Returns [number, remainingText] or null if no number found.
 */
export function parseLeadingNumber(text: string): [number, string] | null {
  // Strip any non-digit characters from the start (Slack can prepend whitespace/unicode)
  const cleaned = text.replace(/^[^\d]+/, "");
  const match = cleaned.match(/^(\d+)\s*(.*)/s);
  if (!match) return null;
  const num = parseInt(match[1], 10);
  if (isNaN(num)) return null;
  return [num, match[2].trim()];
}

/**
 * Find a standalone number anywhere in the text.
 * Returns [number, textWithNumberRemoved] or null if no number found.
 */
export function extractNumber(text: string): [number, string] | null {
  const match = text.match(/\b(\d+)\b/);
  if (!match) return null;
  const num = parseInt(match[1], 10);
  if (isNaN(num)) return null;
  const remaining = (text.slice(0, match.index) + text.slice(match.index! + match[0].length))
    .replace(/  +/g, " ")
    .trim();
  return [num, remaining];
}
