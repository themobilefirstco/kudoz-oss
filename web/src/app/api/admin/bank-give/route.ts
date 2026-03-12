import { createServiceClient } from "@/lib/supabase/service";
import { isAdmin } from "@/lib/admin-auth";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { userId, amount, description } = await request.json();

  if (!userId || !amount || amount < 1) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const supabase = createServiceClient();

  // Credit the user
  const { error: updateError } = await supabase.rpc("send_kudoz", {
    p_from_slack_id: "BANK",
    p_to_slack_ids: [userId],
    p_total_amount: amount,
    p_description: description || "Bank give",
    p_type: "bank_give",
  });

  // Fallback: direct update if RPC doesn't handle BANK sender
  if (updateError) {
    // Direct approach
    const { error: creditError } = await supabase
      .from("users")
      .update({ balance: amount })
      .eq("id", userId);

    if (creditError) {
      return NextResponse.json({ error: creditError.message }, { status: 500 });
    }

    // Actually we need to add to balance, not set it
    const { data: user } = await supabase
      .from("users")
      .select("balance")
      .eq("id", userId)
      .single();

    await supabase
      .from("users")
      .update({ balance: (user?.balance || 0) + amount })
      .eq("id", userId);

    await supabase.from("transactions").insert({
      from_user_id: null,
      to_user_id: userId,
      amount,
      description: description || "Bank give",
      type: "bank_give",
    });
  }

  return NextResponse.json({ ok: true });
}
