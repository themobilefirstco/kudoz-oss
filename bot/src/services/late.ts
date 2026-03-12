import { getServiceClient, LATE_DEDUP_WINDOW_MINUTES } from "@kudoz/shared";

const supabase = getServiceClient();

/**
 * Check if the same late_user was already reported in the last LATE_DEDUP_WINDOW_MINUTES.
 * Returns true if a duplicate exists (should be blocked).
 */
export async function isDuplicateLateReport(
  lateUserSlackId: string
): Promise<boolean> {
  // Get user id
  const { data: user } = await supabase
    .from("users")
    .select("id")
    .eq("slack_id", lateUserSlackId)
    .single();

  if (!user) return false;

  const windowStart = new Date(
    Date.now() - LATE_DEDUP_WINDOW_MINUTES * 60 * 1000
  ).toISOString();

  const { data, error } = await supabase
    .from("late_reports")
    .select("id")
    .eq("late_user_id", user.id)
    .gte("created_at", windowStart)
    .limit(1);

  if (error) {
    console.error("[isDuplicateLateReport] error:", error);
    return false;
  }

  return (data?.length ?? 0) > 0;
}

/**
 * Insert a late report into the DB.
 */
export async function createLateReport(
  reporterSlackId: string,
  lateUserSlackIds: string[],
  minutes: number,
  meetingName: string
): Promise<{ success: boolean; error?: string; skippedDuplicates: string[] }> {
  try {
    const { data: reporter } = await supabase
      .from("users")
      .select("id")
      .eq("slack_id", reporterSlackId)
      .single();

    if (!reporter) {
      return { success: false, error: "Reporter not found in DB", skippedDuplicates: [] };
    }

    const skippedDuplicates: string[] = [];
    const inserted: string[] = [];

    for (const lateSlackId of lateUserSlackIds) {
      const isDup = await isDuplicateLateReport(lateSlackId);
      if (isDup) {
        skippedDuplicates.push(lateSlackId);
        continue;
      }

      const { data: lateUser } = await supabase
        .from("users")
        .select("id")
        .eq("slack_id", lateSlackId)
        .single();

      if (!lateUser) continue;

      const { error } = await supabase.from("late_reports").insert({
        reporter_id: reporter.id,
        late_user_id: lateUser.id,
        minutes,
        meeting_name: meetingName,
      });

      if (error) {
        console.error("[createLateReport] insert error:", error);
        continue;
      }

      inserted.push(lateSlackId);
    }

    if (inserted.length === 0 && skippedDuplicates.length > 0) {
      return {
        success: false,
        error: "All users were already reported in the last 25 minutes",
        skippedDuplicates,
      };
    }

    return { success: inserted.length > 0, skippedDuplicates };
  } catch (err) {
    console.error("[createLateReport] Unexpected error:", err);
    return { success: false, error: "Something went wrong. Try again.", skippedDuplicates: [] };
  }
}
