import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { DietPlan, User } from "@/models";

const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB

function sanitizePdfFilename(raw: string): string {
  const base = (raw || "diet-plan.pdf").replace(/[^a-zA-Z0-9._-]/g, "_");
  return base.toLowerCase().endsWith(".pdf") ? base : `${base}.pdf`;
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== "owner") {
      return NextResponse.json({ error: "Owner/Trainer access required." }, { status: 403 });
    }

    const formData = await req.formData();
    const memberId = String(formData.get("memberId") || "").trim();
    const title = String(formData.get("title") || "").trim();
    const notes = String(formData.get("notes") || "").trim();
    const file = formData.get("file");

    if (!memberId) {
      return NextResponse.json({ error: "Member ID is required." }, { status: 400 });
    }
    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: "Please attach a valid PDF file." }, { status: 400 });
    }
    if (file.size > MAX_PDF_BYTES) {
      return NextResponse.json(
        { error: "PDF size must be 10 MB or less." },
        { status: 400 }
      );
    }

    const isPdfMime =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");
    if (!isPdfMime) {
      return NextResponse.json(
        { error: "Only PDF files (.pdf) are allowed." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const header = buffer.subarray(0, 5).toString("utf8");
    if (!header.startsWith("%PDF-")) {
      return NextResponse.json(
        { error: "Invalid PDF file content." },
        { status: 400 }
      );
    }

    await connectDB();
    const member = await User.findById(memberId).lean();
    if (!member) {
      return NextResponse.json({ error: "Member not found." }, { status: 404 });
    }

    const cleanName = sanitizePdfFilename(file.name);
    const uploadedAt = new Date();

    const updated = await DietPlan.findOneAndUpdate(
      { memberId: member._id },
      {
        $set: {
          title: title || `${member.name} — Diet Plan (PDF)`,
          notes,
          assignedBy: session.name,
          pdfFile: {
            filename: cleanName,
            contentType: "application/pdf",
            sizeBytes: buffer.length,
            data: buffer,
            uploadedAt,
          },
        },
        $setOnInsert: {
          memberId: member._id,
          dailyCalories: 0,
          proteinGrams: 0,
          carbsGrams: 0,
          fatsGrams: 0,
          waterLiters: 3.5,
          meals: [],
        },
      },
      { upsert: true, new: true }
    )
      .select("-pdfFile.data")
      .lean();

    return NextResponse.json(
      {
        ok: true,
        title: updated?.title,
        pdfMeta: {
          hasPdf: true,
          filename: cleanName,
          sizeBytes: buffer.length,
          uploadedAt,
          url: `/api/diet-pdf/${String(member._id)}`,
          downloadUrl: `/api/diet-pdf/${String(member._id)}?download=1`,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Diet PDF upload error:", error);
    return NextResponse.json(
      { error: "Unable to upload diet PDF right now." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== "owner") {
      return NextResponse.json({ error: "Owner/Trainer access required." }, { status: 403 });
    }

    const url = new URL(req.url);
    const memberId = (url.searchParams.get("memberId") || "").trim();
    if (!memberId) {
      return NextResponse.json({ error: "memberId is required." }, { status: 400 });
    }

    await connectDB();
    await DietPlan.findOneAndUpdate(
      { memberId },
      { $unset: { pdfFile: "" } }
    );

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Delete Diet PDF error:", error);
    return NextResponse.json(
      { error: "Failed to remove diet PDF." },
      { status: 500 }
    );
  }
}
