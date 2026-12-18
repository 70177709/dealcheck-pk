import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import { serializeUser, setAuthCookie, signAuthToken } from "@/lib/auth";
import { ensureDemoUserAndAudits } from "@/lib/demoSeed";

export async function POST() {
  try {
    await connectDB();

    const { user } = await ensureDemoUserAndAudits();

    const token = await signAuthToken({
      id: String(user._id),
      name: user.name,
      email: user.email,
    });
    await setAuthCookie(token);

    return NextResponse.json({ user: serializeUser(user) }, { status: 200 });
  } catch (error) {
    console.error("Demo auth route error:", error?.message || "Unknown error");
    return NextResponse.json(
      { error: "Unable to launch demo session right now." },
      { status: 500 }
    );
  }
}
