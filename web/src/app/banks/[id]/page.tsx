import { createServiceClient } from "@/lib/supabase/service";
import { notFound } from "next/navigation";
import { BankDetailClient } from "./bank-detail-client";

export const revalidate = 0;

export default async function BankDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = createServiceClient();

  const { data: user } = await supabase
    .from("users")
    .select("*")
    .eq("id", id)
    .single();

  if (!user) return notFound();

  const [{ data: received }, { data: given }, { data: lateReports }] =
    await Promise.all([
      supabase
        .from("transactions")
        .select(
          `
          *,
          from_user:users!transactions_from_user_id_fkey(id, display_name, avatar_url, slack_name)
        `
        )
        .eq("to_user_id", id)
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("transactions")
        .select(
          `
          *,
          to_user:users!transactions_to_user_id_fkey(id, display_name, avatar_url, slack_name)
        `
        )
        .eq("from_user_id", id)
        .eq("type", "give")
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("late_reports")
        .select("minutes")
        .eq("late_user_id", id),
    ]);

  const totalReceived = (received || []).reduce((s, t) => s + t.amount, 0);
  const totalGiven = (given || []).reduce((s, t) => s + t.amount, 0);
  const totalLateMinutes = (lateReports || []).reduce(
    (s, r) => s + r.minutes,
    0
  );

  return (
    <BankDetailClient
      user={user}
      received={received || []}
      given={given || []}
      totalReceived={totalReceived}
      totalGiven={totalGiven}
      totalLateMinutes={totalLateMinutes}
      lateCount={lateReports?.length || 0}
    />
  );
}
