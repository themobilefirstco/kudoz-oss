import { createServiceClient } from "@/lib/supabase/service";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const supabase = createServiceClient();
  const url = new URL(request.url);
  const limit = Math.min(parseInt(url.searchParams.get("limit") || "50"), 100);
  const offset = parseInt(url.searchParams.get("offset") || "0");

  const { data: transactions, error } = await supabase
    .from("transactions")
    .select(
      `
      *,
      from_user:users!transactions_from_user_id_fkey(id, display_name, avatar_url, slack_name),
      to_user:users!transactions_to_user_id_fkey(id, display_name, avatar_url, slack_name)
    `
    )
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(transactions);
}
