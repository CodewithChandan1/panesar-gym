import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import {
  AUTH_COOKIE_NAME,
  cookieOptions,
  signAuthToken,
  verifyPassword,
} from "@/lib/auth";
import { User } from "@/models";

export async function POST(req: Request) {
  try {
    await connectDB();
    await ensureSeeded();

    const body = (await req.json()) as {
      email?: string;
      password?: string;
    };

    const email = (body.email || "").trim().toLowerCase();
    const password = body.password || "";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    const user = await User.findOne({ email });
    if (!user || !user.passwordHash) {
      return NextResponse.json(
        { error: "Invalid email or password (or use Continue with Google)." },
        { status: 401 }
      );
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const token = await signAuthToken({
      userId: String(user._id),
      email: user.email,
      role: user.role,
      name: user.name,
      profileCompleted: user.profileCompleted,
    });

    const redirectTo =
      user.role === "owner"
        ? "/owner"
        : user.profileCompleted
          ? "/dashboard"
          : "/complete-profile";

    const response = NextResponse.json({
      user: {
        id: String(user._id),
        name: user.name,
        email: user.email,
        role: user.role,
        profileCompleted: user.profileCompleted,
      },
      redirectTo,
    });

    response.cookies.set(AUTH_COOKIE_NAME, token, cookieOptions());
    return response;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json({ error: "Login failed." }, { status: 500 });
  }
}
