import { createServiceClient } from "@/lib/supabase/service";
import { isAdmin } from "@/lib/admin-auth";
import { NextResponse } from "next/server";

interface TeamEvent {
  userId: string;
  displayName: string;
  slackName: string;
  avatarUrl: string | null;
  eventType: "birthday" | "anniversary";
  eventDate: string; // MM-DD
  fullDate: string; // YYYY-MM-DD (original)
  nextOccurrence: string; // YYYY-MM-DD
  daysUntil: number; // negative = past
  years?: number; // for anniversaries
  missed?: boolean; // true if past event with no transaction
}

interface MissingData {
  userId: string;
  displayName: string;
  slackName: string;
  missingBirthday: boolean;
  missingStartDate: boolean;
}

export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createServiceClient();

  // Get all active users
  const { data: users, error: usersError } = await supabase
    .from("users")
    .select("id, display_name, slack_name, avatar_url, birthday, start_date")
    .eq("is_active", true)
    .order("display_name");

  if (usersError) {
    return NextResponse.json({ error: usersError.message }, { status: 500 });
  }

  const now = new Date();
  const todayStr = now.toLocaleDateString("en-CA", { timeZone: "Europe/Paris" });
  const todayParts = todayStr.split("-").map(Number);
  const todayDate = new Date(todayParts[0], todayParts[1] - 1, todayParts[2]);

  const events: TeamEvent[] = [];
  const missingData: MissingData[] = [];

  for (const user of users || []) {
    const hasBirthday = !!user.birthday;
    const hasStartDate = !!user.start_date;

    if (!hasBirthday || !hasStartDate) {
      missingData.push({
        userId: user.id,
        displayName: user.display_name,
        slackName: user.slack_name,
        missingBirthday: !hasBirthday,
        missingStartDate: !hasStartDate,
      });
    }

    // Birthday event
    if (hasBirthday) {
      const mmdd = user.birthday.slice(5); // MM-DD
      const nextOccurrence = getNextOccurrence(mmdd, todayDate);
      const daysUntil = diffDays(todayDate, nextOccurrence);

      events.push({
        userId: user.id,
        displayName: user.display_name,
        slackName: user.slack_name,
        avatarUrl: user.avatar_url,
        eventType: "birthday",
        eventDate: mmdd,
        fullDate: user.birthday,
        nextOccurrence: formatDate(nextOccurrence),
        daysUntil,
      });
    }

    // Anniversary event
    if (hasStartDate) {
      const mmdd = user.start_date.slice(5);
      const startYear = parseInt(user.start_date.slice(0, 4), 10);
      const nextOccurrence = getNextOccurrence(mmdd, todayDate);
      const nextYear = nextOccurrence.getFullYear();
      const years = nextYear - startYear;

      // Only show if at least 1 year
      if (years >= 1) {
        const daysUntil = diffDays(todayDate, nextOccurrence);

        events.push({
          userId: user.id,
          displayName: user.display_name,
          slackName: user.slack_name,
          avatarUrl: user.avatar_url,
          eventType: "anniversary",
          eventDate: mmdd,
          fullDate: user.start_date,
          nextOccurrence: formatDate(nextOccurrence),
          daysUntil,
          years,
        });
      }
    }
  }

  // Check for missed events (past 7 days) — look for events with no matching transaction
  const sevenDaysAgo = new Date(todayDate);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  // Get recent birthday/anniversary transactions from the past 7 days
  const { data: recentTxs } = await supabase
    .from("transactions")
    .select("to_user_id, type, created_at")
    .in("type", ["birthday", "anniversary"])
    .gte("created_at", sevenDaysAgo.toISOString());

  const recentTxSet = new Set(
    (recentTxs || []).map((tx) => `${tx.to_user_id}:${tx.type}`)
  );

  // Mark missed events
  for (const event of events) {
    // Check if this event's MM-DD was in the past 7 days
    const eventThisYear = parseMMDD(event.eventDate, todayDate.getFullYear());
    const eventLastYear = parseMMDD(event.eventDate, todayDate.getFullYear() - 1);

    let recentEventDate: Date | null = null;
    if (diffDays(sevenDaysAgo, eventThisYear) >= 0 && diffDays(eventThisYear, todayDate) >= 0) {
      recentEventDate = eventThisYear;
    } else if (diffDays(sevenDaysAgo, eventLastYear) >= 0 && diffDays(eventLastYear, todayDate) >= 0) {
      recentEventDate = eventLastYear;
    }

    if (recentEventDate) {
      const key = `${event.userId}:${event.eventType}`;
      event.missed = !recentTxSet.has(key);
      // Update daysUntil to be negative for past events
      event.daysUntil = diffDays(todayDate, recentEventDate);
    }
  }

  // Sort: missed first, then by daysUntil ascending
  events.sort((a, b) => {
    if (a.missed && !b.missed) return -1;
    if (!a.missed && b.missed) return 1;
    return a.daysUntil - b.daysUntil;
  });

  // Filter to relevant window: missed (past 7 days) + upcoming 90 days
  const filtered = events.filter(
    (e) => (e.missed && e.daysUntil >= -7) || (e.daysUntil >= 0 && e.daysUntil <= 90)
  );

  return NextResponse.json({ events: filtered, missingData });
}

function getNextOccurrence(mmdd: string, today: Date): Date {
  const [mm, dd] = mmdd.split("-").map(Number);
  const thisYear = new Date(today.getFullYear(), mm - 1, dd);
  if (thisYear >= today) return thisYear;
  return new Date(today.getFullYear() + 1, mm - 1, dd);
}

function parseMMDD(mmdd: string, year: number): Date {
  const [mm, dd] = mmdd.split("-").map(Number);
  return new Date(year, mm - 1, dd);
}

function diffDays(from: Date, to: Date): number {
  const msPerDay = 86400000;
  return Math.round((to.getTime() - from.getTime()) / msPerDay);
}

function formatDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}
