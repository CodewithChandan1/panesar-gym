import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ user: null }, { status: 401 });
    }
    return NextResponse.json({
      user: {
        id: String(user._id),
        name: user.name,
        email: user.email,
        role: user.role,
        age: user.age ?? null,
        weightKg: user.weightKg ?? null,
        whatsappNumber: user.whatsappNumber,
        avatarUrl: user.avatarUrl || null,
        profileCompleted: user.profileCompleted,
        qrToken: user.qrToken,
      },
    });
  } catch {
    return NextResponse.json({ user: null }, { status: 401 });
  }
}
