import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { DietPlan } from "@/models";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ memberId: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { memberId } = await params;
    if (session.role !== "owner" && session.userId !== memberId) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    await connectDB();
    const doc = await DietPlan.findOne({ memberId }).select("pdfFile title");

    const pdfData = doc?.pdfFile?.data;
    if (!pdfData) {
      return NextResponse.json({ error: "Diet PDF not found." }, { status: 404 });
    }

    const url = new URL(req.url);
    const isDownload = url.searchParams.get("download") === "1";
    const filename = (doc.pdfFile?.filename || "panesar-diet-plan.pdf").replace(
      /["\r\n]/g,
      ""
    );

    let buf: Buffer;
    if (Buffer.isBuffer(pdfData)) {
      buf = pdfData;
    } else if (pdfData && typeof pdfData === "object" && "buffer" in pdfData) {
      const inner = (pdfData as { buffer: Uint8Array }).buffer;
      buf = Buffer.from(inner);
    } else {
      buf = Buffer.from(pdfData as Uint8Array);
    }

    return new NextResponse(new Uint8Array(buf), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Length": String(buf.byteLength),
        "Content-Disposition": `${isDownload ? "attachment" : "inline"}; filename="${filename}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("Serve Diet PDF error:", error);
    return NextResponse.json(
      { error: "Unable to retrieve diet PDF." },
      { status: 500 }
    );
  }
}
