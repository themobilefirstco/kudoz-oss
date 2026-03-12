import { createServiceClient } from "@/lib/supabase/service";
import { NextResponse } from "next/server";

export async function GET() {
  const supabase = createServiceClient();

  const { data: users, error } = await supabase
    .from("users")
    .select("*")
    .eq("is_active", true)
    .order("balance", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(users);
}
