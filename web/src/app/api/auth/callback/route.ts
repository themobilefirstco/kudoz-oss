import { NextRequest, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";
import { verifyMagicLinkToken, setUserCookie } from "@/lib/user-auth";

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");

  if (!token) {
    return NextResponse.redirect(new URL("/login?error=missing_token", req.url));
  }

  const payload = await verifyMagicLinkToken(token);
  if (!payload) {
    return NextResponse.redirect(new URL("/login?error=invalid_token", req.url));
  }

  const supabase = createServiceClient();
  const { data: user } = await supabase
    .from("users")
    .select("id")
    .eq("email", payload.email)
    .single();

  if (!user) {
    return NextResponse.redirect(new URL("/login?error=no_user", req.url));
  }

  await setUserCookie(user.id);
  return NextResponse.redirect(new URL("/shop", req.url));
}
