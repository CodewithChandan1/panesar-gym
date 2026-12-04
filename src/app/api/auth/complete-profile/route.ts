import { NextResponse } from "next/server";
import {
  AUTH_COOKIE_NAME,
  cookieOptions,
  getSessionUser,
  signAuthToken,
} from "@/lib/auth";
import { normalizeWhatsAppNumber } from "@/lib/constants";

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json()) as {
      name?: string;
      age?: number | string;
      weightKg?: number | string;
      whatsappNumber?: string;
    };

    const name = (body.name || "").trim();
    const whatsappNumber = normalizeWhatsAppNumber(body.whatsappNumber || "");
    const age = body.age ? Number(body.age) : undefined;
    const weightKg = body.weightKg ? Number(body.weightKg) : undefined;

    if (!name || !whatsappNumber || whatsappNumber.length < 10) {
      return NextResponse.json(
        {
          error:
            "Name and a valid WhatsApp number (10+ digits) are required for gym reminders.",
        },
        { status: 400 }
      );
    }

    user.name = name;
    if (age && !Number.isNaN(age)) user.age = age;
    if (weightKg && !Number.isNaN(weightKg)) user.weightKg = weightKg;
    user.whatsappNumber = whatsappNumber;
    user.profileCompleted = true;
    await user.save();

    const token = await signAuthToken({
      userId: String(user._id),
      email: user.email,
      role: user.role,
      name: user.name,
      profileCompleted: true,
    });

    const redirectTo = user.role === "owner" ? "/owner" : "/dashboard";
    const response = NextResponse.json({
      ok: true,
      redirectTo,
      user: {
        id: String(user._id),
        name: user.name,
        email: user.email,
        role: user.role,
        age: user.age,
        weightKg: user.weightKg,
        whatsappNumber: user.whatsappNumber,
        profileCompleted: true,
      },
    });
    response.cookies.set(AUTH_COOKIE_NAME, token, cookieOptions());
    return response;
  } catch (error) {
    console.error("Complete profile error:", error);
    return NextResponse.json(
      { error: "Failed to save profile details." },
      { status: 500 }
    );
  }
}
