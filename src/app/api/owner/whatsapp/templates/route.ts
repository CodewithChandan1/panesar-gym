import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import {
  getWhatsAppTemplates,
  saveWhatsAppTemplates,
  type TemplateItem,
} from "@/lib/whatsapp";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "owner") {
    return NextResponse.json({ error: "Owner access required" }, { status: 403 });
  }
  const templates = await getWhatsAppTemplates();
  return NextResponse.json({ templates });
}

export async function PUT(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== "owner") {
      return NextResponse.json({ error: "Owner access required" }, { status: 403 });
    }

    const body = (await req.json()) as { templates?: TemplateItem[] };
    if (!Array.isArray(body.templates)) {
      return NextResponse.json({ error: "Invalid templates array" }, { status: 400 });
    }

    const saved = await saveWhatsAppTemplates(body.templates);
    return NextResponse.json({ ok: true, templates: saved });
  } catch (error) {
    console.error("Save templates error:", error);
    return NextResponse.json(
      { error: "Unable to save templates." },
      { status: 500 }
    );
  }
}
