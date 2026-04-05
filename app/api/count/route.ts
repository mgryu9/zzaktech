import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase";

export async function GET() {
  try {
    const adminClient = createAdminClient();

    const { count, error } = await adminClient
      .from("waitlist")
      .select("*", { count: "exact", head: true });

    if (error) {
      console.error("Supabase count error:", error);
      return NextResponse.json({ count: 0 }, { status: 200 });
    }

    return NextResponse.json({ count: count ?? 0 }, { status: 200 });
  } catch (error) {
    console.error("Count API error:", error);
    return NextResponse.json({ count: 0 }, { status: 200 });
  }
}
