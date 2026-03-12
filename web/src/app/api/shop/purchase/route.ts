import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { createServiceClient } from "@/lib/supabase/service";
import { getUser } from "@/lib/user-auth";

export async function POST(req: NextRequest) {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: "Not logged in" }, { status: 401 });
  }

  const { rewardId } = await req.json();
  if (!rewardId) {
    return NextResponse.json({ error: "Missing rewardId" }, { status: 400 });
  }

  const supabase = createServiceClient();

  // Get reward details for the email
  const { data: reward } = await supabase
    .from("rewards")
    .select("*")
    .eq("id", rewardId)
    .single();

  if (!reward) {
    return NextResponse.json({ error: "Reward not found" }, { status: 404 });
  }

  // Call the purchase RPC
  const { data: result, error } = await supabase.rpc("purchase_reward", {
    p_user_slack_id: user.slack_id,
    p_reward_id: rewardId,
  });

  if (error) {
    return NextResponse.json(
      { error: error.message || "Purchase failed" },
      { status: 400 }
    );
  }

  if (result && typeof result === "object" && "error" in result) {
    return NextResponse.json(
      { error: (result as { error: string }).error },
      { status: 400 }
    );
  }

  // Get updated balance
  const { data: updatedUser } = await supabase
    .from("users")
    .select("balance")
    .eq("id", user.id)
    .single();

  // Send notification email
  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    await resend.emails.send({
      from: "Kudoz <kudoz@yourdomain.com>", // TODO: Set your Resend verified domain
      to: process.env.NOTIFICATION_EMAIL || "ops@yourcompany.com",
      subject: `₭ Purchase: ${user.display_name} requested ${reward.name}`,
      html: `
        <div style="font-family: sans-serif; max-width: 500px; margin: 0 auto; padding: 40px 20px;">
          <h2 style="margin-bottom: 16px;">New Kudoz Purchase</h2>
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 8px 0; color: #666;">Who</td>
              <td style="padding: 8px 0; font-weight: 600;">${user.display_name}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #666;">Reward</td>
              <td style="padding: 8px 0; font-weight: 600;">${reward.name}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #666;">Price</td>
              <td style="padding: 8px 0; font-weight: 600;">${reward.price} ₭</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #666;">Remaining balance</td>
              <td style="padding: 8px 0; font-weight: 600;">${updatedUser?.balance ?? "?"} ₭</td>
            </tr>
          </table>
          <p style="color: #999; font-size: 12px; margin-top: 24px;">
            Sent from Kudoz Shop. Please fulfill this request.
          </p>
        </div>
      `,
    });
  } catch {
    // Email failure shouldn't block the purchase
    console.error("Failed to send purchase notification email");
  }

  return NextResponse.json({ ok: true, result, balance: updatedUser?.balance });
}
