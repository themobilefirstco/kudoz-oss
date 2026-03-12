import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { createServiceClient } from "@/lib/supabase/service";

const COOKIE_NAME = "kudoz-user";
const secret = () => new TextEncoder().encode(process.env.AUTH_SECRET || "dev-secret");

export async function createMagicLinkToken(email: string): Promise<string> {
  return new SignJWT({ email })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("15m")
    .sign(secret());
}

export async function verifyMagicLinkToken(
  token: string
): Promise<{ email: string } | null> {
  try {
    const { payload } = await jwtVerify(token, secret());
    return { email: payload.email as string };
  } catch {
    return null;
  }
}

export async function setUserCookie(userId: string) {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, userId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 30, // 30 days
    path: "/",
  });
}

export async function clearUserCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

export interface AuthUser {
  id: string;
  slack_id: string;
  slack_name: string;
  display_name: string;
  email: string;
  balance: number;
}

export async function getUser(): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  const userId = cookieStore.get(COOKIE_NAME)?.value;
  if (!userId) return null;

  const supabase = createServiceClient();
  const { data } = await supabase
    .from("users")
    .select("id, slack_id, slack_name, display_name, email, balance")
    .eq("id", userId)
    .single();

  if (!data) return null;
  return data as AuthUser;
}
