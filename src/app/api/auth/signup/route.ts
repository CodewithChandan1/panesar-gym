import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import {
  AUTH_COOKIE_NAME,
  cookieOptions,
  generateQrToken,
  hashPassword,
  signAuthToken,
} from "@/lib/auth";
import { normalizeWhatsAppNumber } from "@/lib/constants";
import { User } from "@/models";

export async function POST(req: Request) {
  try {
    await connectDB();
    await ensureSeeded();

    const body = (await req.json()) as {
      name?: string;
      email?: string;
      password?: string;
      age?: number | string;
      weightKg?: number | string;
      whatsappNumber?: string;
    };

    const name = (body.name || "").trim();
    const email = (body.email || "").trim().toLowerCase();
    const password = body.password || "";
    const whatsappNumber = normalizeWhatsAppNumber(body.whatsappNumber || "");
    const age = body.age ? Number(body.age) : undefined;
    const weightKg = body.weightKg ? Number(body.weightKg) : undefined;

    if (!name || !email || password.length < 6 || !whatsappNumber || whatsappNumber.length < 10) {
      return NextResponse.json(
        {
          error:
            "Please provide full name, valid email, password (6+ chars), and a valid WhatsApp number.",
        },
        { status: 400 }
      );
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists. Please log in." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);
    const user = await User.create({
      name,
      email,
      passwordHash,
      role: "member",
      age: age && !Number.isNaN(age) ? age : undefined,
      weightKg: weightKg && !Number.isNaN(weightKg) ? weightKg : undefined,
      whatsappNumber,
      profileCompleted: true,
      qrToken: generateQrToken(name),
    });

    const token = await signAuthToken({
      userId: String(user._id),
      email: user.email,
      role: user.role,
      name: user.name,
      profileCompleted: true,
    });

    const response = NextResponse.json(
      {
        user: {
          id: String(user._id),
          name: user.name,
          email: user.email,
          role: user.role,
          profileCompleted: true,
        },
        redirectTo: "/dashboard",
      },
      { status: 201 }
    );

    response.cookies.set(AUTH_COOKIE_NAME, token, cookieOptions());
    return response;
  } catch (error) {
    console.error("Signup error:", error);
    return NextResponse.json(
      { error: "Unable to create account right now." },
      { status: 500 }
    );
  }
}
