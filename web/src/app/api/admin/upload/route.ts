import { createServiceClient } from "@/lib/supabase/service";
import { isAdmin } from "@/lib/admin-auth";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await request.formData();
  const file = formData.get("file") as File | null;
  const rewardId = formData.get("rewardId") as string | null;

  if (!file || !rewardId) {
    return NextResponse.json({ error: "Missing file or rewardId" }, { status: 400 });
  }

  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `rewards/${rewardId}.${ext}`;

  const supabase = createServiceClient();

  // Upload to Supabase Storage
  const buffer = Buffer.from(await file.arrayBuffer());
  const { error: uploadError } = await supabase.storage
    .from("reward-images")
    .upload(path, buffer, {
      contentType: file.type,
      upsert: true,
    });

  if (uploadError) {
    return NextResponse.json({ error: uploadError.message }, { status: 500 });
  }

  // Get public URL
  const { data: urlData } = supabase.storage
    .from("reward-images")
    .getPublicUrl(path);

  const publicUrl = urlData.publicUrl;

  // Update reward record
  const { error: updateError } = await supabase
    .from("rewards")
    .update({ image_url: publicUrl })
    .eq("id", rewardId);

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 });
  }

  return NextResponse.json({ url: publicUrl });
}
