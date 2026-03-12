import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { createServiceClient } from "@/lib/supabase/service";
import { createMagicLinkToken } from "@/lib/user-auth";

export async function POST(req: NextRequest) {
  const { email } = await req.json();

  // TODO: Change this to your company's email domain
  const EMAIL_DOMAIN = "@yourcompany.com";

  if (!email || !email.endsWith(EMAIL_DOMAIN)) {
    return NextResponse.json(
      { error: `Must use a ${EMAIL_DOMAIN} email` },
      { status: 400 }
    );
  }

  const supabase = createServiceClient();
  const { data: user } = await supabase
    .from("users")
    .select("id, display_name, email")
    .eq("email", email.toLowerCase())
    .single();

  if (!user) {
    return NextResponse.json(
      { error: "No Kudoz account found for this email" },
      { status: 404 }
    );
  }

  const token = await createMagicLinkToken(email.toLowerCase());

  const origin = req.nextUrl.origin;
  const magicLink = `${origin}/api/auth/callback?token=${token}`;

  const resend = new Resend(process.env.RESEND_API_KEY);
  await resend.emails.send({
    from: "Kudoz <kudoz@yourdomain.com>", // TODO: Set your Resend verified domain
    to: email.toLowerCase(),
    subject: "Your Kudoz login link",
    html: `
      <div style="font-family: sans-serif; max-width: 400px; margin: 0 auto; padding: 40px 20px;">
        <h2 style="margin-bottom: 8px;">Hey ${user.display_name.split(" ")[0]}!</h2>
        <p style="color: #666; margin-bottom: 24px;">Click below to log into the Kudoz Shop.</p>
        <a href="${magicLink}" style="display: inline-block; background: #F5C518; color: #1A0F05; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600;">
          LOG IN TO KUDOZ
        </a>
        <p style="color: #999; font-size: 12px; margin-top: 24px;">This link expires in 15 minutes.</p>
      </div>
    `,
  });

  return NextResponse.json({ ok: true });
}
