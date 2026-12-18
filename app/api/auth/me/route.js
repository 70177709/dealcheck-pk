import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import User from "@/models/User";
import {
  clearAuthCookie,
  getCurrentUser,
  serializeUser,
  setAuthCookie,
  signAuthToken,
} from "@/lib/auth";
import { formatZodErrors, profileUpdateSchema } from "@/lib/validators";

export async function GET() {
  try {
    const sessionUser = await getCurrentUser();
    if (!sessionUser) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    await connectDB();

    const user = await User.findById(sessionUser.id)
      .select("-passwordHash")
      .lean();

    if (!user) {
      await clearAuthCookie();
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    return NextResponse.json({ user: serializeUser(user) }, { status: 200 });
  } catch (error) {
    console.error("Auth me GET error:", error?.message || "Unknown error");
    return NextResponse.json(
      { error: "Unable to load profile right now." },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  try {
    const sessionUser = await getCurrentUser();
    if (!sessionUser) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const parsed = profileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validation failed.",
          details: formatZodErrors(parsed.error),
        },
        { status: 400 }
      );
    }

    const updates = {};
    if (parsed.data.name !== undefined) updates.name = parsed.data.name;
    if (parsed.data.city !== undefined) updates.city = parsed.data.city;
    if (parsed.data.preferredLanguage !== undefined) {
      updates.preferredLanguage = parsed.data.preferredLanguage;
    }

    await connectDB();

    const updatedUser = await User.findByIdAndUpdate(
      sessionUser.id,
      { $set: updates },
      { new: true, runValidators: true }
    )
      .select("-passwordHash")
      .lean();

    if (!updatedUser) {
      await clearAuthCookie();
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    if (updates.name !== undefined && updates.name !== sessionUser.name) {
      const token = await signAuthToken({
        id: String(updatedUser._id),
        name: updatedUser.name,
        email: updatedUser.email,
      });
      await setAuthCookie(token);
    }

    return NextResponse.json(
      { user: serializeUser(updatedUser) },
      { status: 200 }
    );
  } catch (error) {
    console.error("Auth me PATCH error:", error?.message || "Unknown error");
    return NextResponse.json(
      { error: "Unable to update profile right now." },
      { status: 500 }
    );
  }
}
