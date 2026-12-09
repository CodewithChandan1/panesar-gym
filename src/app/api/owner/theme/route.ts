import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { getSession } from "@/lib/auth";
import { getThemeAccent, setThemeAccent } from "@/lib/theme";
import {
  ACCENT_CONTRAST_BASE,
  ACCENT_PRESETS,
  DEFAULT_ACCENT,
  MIN_ACCENT_CONTRAST,
  contrastRatio,
  normalizeHex,
} from "@/lib/theme-shared";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "owner") {
    return NextResponse.json({ error: "Owner access required." }, { status: 403 });
  }
  return NextResponse.json({
    accent: await getThemeAccent(),
    defaultAccent: DEFAULT_ACCENT,
    presets: ACCENT_PRESETS,
  });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || session.role !== "owner") {
    return NextResponse.json({ error: "Owner access required." }, { status: 403 });
  }
  const body = (await req.json().catch(() => ({}))) as { accent?: string };
  const hex = normalizeHex(body.accent || "");
  if (!hex) {
    return NextResponse.json({ error: "Enter a valid colour like #B4F224." }, { status: 400 });
  }
  const ratio = contrastRatio(hex, ACCENT_CONTRAST_BASE);
  if (ratio < MIN_ACCENT_CONTRAST) {
    return NextResponse.json(
      {
        error: `This colour is too dark (contrast ${ratio.toFixed(1)}:1). Choose a brighter colour so buttons and text stay readable.`,
      },
      { status: 400 }
    );
  }
  try {
    const accent = await setThemeAccent(hex, session.name);
    revalidateTag("site-theme", "max");
    return NextResponse.json({ ok: true, accent });
  } catch (error) {
    console.error("Theme save error:", error);
    return NextResponse.json({ error: "Unable to save theme." }, { status: 500 });
  }
}
