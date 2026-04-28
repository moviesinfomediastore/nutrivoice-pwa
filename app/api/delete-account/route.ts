import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  // Create admin client with service role key
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

  if (!serviceRoleKey) {
    return NextResponse.json({ error: "Service role key not configured" }, { status: 500 });
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // Get user from authorization header
  const authHeader = request.headers.get("authorization");
  const token = authHeader?.replace("Bearer ", "");

  if (!token) {
    // Try getting user from cookie/session  
    const { createClient: createBrowserClient } = await import("@/lib/supabase/server");
    const browserClient = await createBrowserClient();
    const { data: { user }, error: authError } = await browserClient.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Delete user data
    const userId = user.id;
    await supabase.from("ingredients").delete().in(
      "meal_id",
      (await supabase.from("meals").select("id").eq("user_id", userId)).data?.map((m) => m.id) ?? []
    );
    await supabase.from("meals").delete().eq("user_id", userId);
    await supabase.from("weights").delete().eq("user_id", userId);
    await supabase.from("water_logs").delete().eq("user_id", userId);
    await supabase.from("profiles").delete().eq("id", userId);

    // Delete auth user
    const { error: deleteError } = await supabase.auth.admin.deleteUser(userId);
    if (deleteError) {
      return NextResponse.json({ error: "Failed to delete user" }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  }

  // Verify the token
  const { data: { user }, error: verifyError } = await supabase.auth.getUser(token);
  if (verifyError || !user) {
    return NextResponse.json({ error: "Invalid token" }, { status: 401 });
  }

  const userId = user.id;

  // Delete all user data in order (respecting FK constraints)
  await supabase.from("ingredients").delete().in(
    "meal_id",
    (await supabase.from("meals").select("id").eq("user_id", userId)).data?.map((m) => m.id) ?? []
  );
  await supabase.from("meals").delete().eq("user_id", userId);
  await supabase.from("weights").delete().eq("user_id", userId);
  await supabase.from("water_logs").delete().eq("user_id", userId);
  await supabase.from("profiles").delete().eq("id", userId);

  // Delete auth user
  const { error: deleteError } = await supabase.auth.admin.deleteUser(userId);
  if (deleteError) {
    return NextResponse.json({ error: "Failed to delete user" }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
