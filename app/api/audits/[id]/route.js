import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { isValidObjectId, serializeListingAudit } from "@/lib/auditHelpers";
import { formatZodErrors, watchlistUpdateSchema } from "@/lib/validators";
import ListingAudit from "@/models/ListingAudit";

async function authorizeAuditRequest(params) {
  const user = await getCurrentUser();
  if (!user) {
    return {
      errorResponse: NextResponse.json(
        { error: "Unauthorized." },
        { status: 401 }
      ),
    };
  }

  const { id } = await params;
  if (!isValidObjectId(id)) {
    return {
      errorResponse: NextResponse.json(
        { error: "Audit not found." },
        { status: 404 }
      ),
    };
  }

  return { user, id };
}

export async function GET(request, { params }) {
  try {
    const auth = await authorizeAuditRequest(params);
    if (auth.errorResponse) return auth.errorResponse;
    const { user, id } = auth;

    await connectDB();

    const doc = await ListingAudit.findOne({ _id: id, userId: user.id }).lean();
    if (!doc) {
      return NextResponse.json({ error: "Audit not found." }, { status: 404 });
    }

    return NextResponse.json(
      { audit: serializeListingAudit(doc) },
      { status: 200 }
    );
  } catch (error) {
    console.error("Audit GET route error:", error?.message || "Unknown error");
    return NextResponse.json(
      { error: "Unable to load audit right now." },
      { status: 500 }
    );
  }
}

export async function PATCH(request, { params }) {
  try {
    const auth = await authorizeAuditRequest(params);
    if (auth.errorResponse) return auth.errorResponse;
    const { user, id } = auth;

    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const parsed = watchlistUpdateSchema.safeParse(body);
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
    if (parsed.data.status !== undefined) updates.status = parsed.data.status;
    if (parsed.data.notes !== undefined) updates.notes = parsed.data.notes;
    if (parsed.data.checklistProgress !== undefined) {
      updates.checklistProgress = parsed.data.checklistProgress;
    }
    if (parsed.data.feedback !== undefined) {
      updates.feedback = parsed.data.feedback;
    }

    await connectDB();

    const updated = await ListingAudit.findOneAndUpdate(
      { _id: id, userId: user.id },
      { $set: updates },
      { new: true, runValidators: true }
    ).lean();

    if (!updated) {
      return NextResponse.json({ error: "Audit not found." }, { status: 404 });
    }

    return NextResponse.json(
      { audit: serializeListingAudit(updated) },
      { status: 200 }
    );
  } catch (error) {
    console.error("Audit PATCH route error:", error?.message || "Unknown error");
    return NextResponse.json(
      { error: "Unable to update audit right now." },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const auth = await authorizeAuditRequest(params);
    if (auth.errorResponse) return auth.errorResponse;
    const { user, id } = auth;

    await connectDB();

    const deleted = await ListingAudit.findOneAndDelete({
      _id: id,
      userId: user.id,
    }).lean();

    if (!deleted) {
      return NextResponse.json({ error: "Audit not found." }, { status: 404 });
    }

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error) {
    console.error("Audit DELETE route error:", error?.message || "Unknown error");
    return NextResponse.json(
      { error: "Unable to delete audit right now." },
      { status: 500 }
    );
  }
}
