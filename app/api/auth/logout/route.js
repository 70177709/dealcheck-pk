import { NextResponse } from "next/server";
import { clearAuthCookie } from "@/lib/auth";

export async function POST() {
  try {
    await clearAuthCookie();
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error) {
    console.error("Logout route error:", error?.message || "Unknown error");
    return NextResponse.json(
      { error: "Unable to sign out right now." },
      { status: 500 }
    );
  }
}
