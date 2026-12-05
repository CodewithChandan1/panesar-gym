import { promises as fs } from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { DIET_TEMPLATES, getDietTemplate } from "@/lib/diet-templates";
import { DietPlan, User } from "@/models";

async function loadTemplatePdf(pdfUrl: string, reqUrl: string): Promise<Buffer | null> {
  // 1) Read from /public on disk (local dev / Node servers)
  const safe = path.posix.normalize(pdfUrl).replace(/^(\.\.(\/|$))+/, "");
  if (!safe.startsWith("/diet-pdfs/") || !safe.endsWith(".pdf")) return null;
  try {
    return await fs.readFile(path.join(process.cwd(), "public", safe));
  } catch {
    // 2) Serverless hosts (e.g. Vercel) serve /public statically — fetch it.
    try {
      const res = await fetch(new URL(safe, reqUrl), { cache: "no-store" });
      if (!res.ok) return null;
      return Buffer.from(await res.arrayBuffer());
    } catch {
      return null;
    }
  }
}

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "owner") {
    return NextResponse.json({ error: "Owner access required." }, { status: 403 });
  }
  return NextResponse.json({ templates: DIET_TEMPLATES });
}

/**
 * Assign a library diet to a member.
 * Body: { memberId: string, templateId: string }
 * Replaces the member's current diet: macros + meal cards, and the PDF chart
 * (PDF templates) or no PDF (manual templates).
 */
export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== "owner") {
      return NextResponse.json({ error: "Owner access required." }, { status: 403 });
    }

    const body = (await req.json()) as { memberId?: string; templateId?: string };
    const memberId = String(body.memberId || "").trim();
    const template = getDietTemplate(String(body.templateId || ""));
    if (!memberId || !template) {
      return NextResponse.json({ error: "Member and diet template are required." }, { status: 400 });
    }

    await connectDB();
    const member = await User.findById(memberId).lean();
    if (!member) {
      return NextResponse.json({ error: "Member not found." }, { status: 404 });
    }

    const meals = template.meals.map((m) => ({
      time: m.time,
      name: m.name,
      items: m.items,
      notes: [`~${m.kcal} kcal • ${m.protein} g protein`, m.notes].filter(Boolean).join(" — "),
    }));

    const $set: Record<string, unknown> = {
      title: template.title,
      dailyCalories: template.dailyCalories,
      proteinGrams: template.proteinGrams,
      carbsGrams: template.carbsGrams,
      fatsGrams: template.fatsGrams,
      waterLiters: template.waterLiters,
      meals,
      notes: template.notes,
      assignedBy: session.name,
    };
    const update: Record<string, unknown> = { $set };

    if (template.pdfUrl) {
      const pdf = await loadTemplatePdf(template.pdfUrl, req.url);
      if (!pdf) {
        return NextResponse.json({ error: "Diet PDF file is missing on the server." }, { status: 500 });
      }
      $set.pdfFile = {
        filename: `panesar-gym-${template.id}.pdf`,
        contentType: "application/pdf",
        sizeBytes: pdf.length,
        data: pdf,
        uploadedAt: new Date(),
      };
    } else {
      update.$unset = { pdfFile: "" };
    }

    await DietPlan.findOneAndUpdate({ memberId: member._id }, update, {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true,
    });

    return NextResponse.json({
      ok: true,
      message: `${template.title} assigned to ${member.name}.`,
    });
  } catch (error) {
    console.error("Assign diet template error:", error);
    return NextResponse.json({ error: "Unable to assign diet plan." }, { status: 500 });
  }
}
