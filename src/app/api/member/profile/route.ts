import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { normalizeWhatsAppNumber } from "@/lib/constants";

export async function PATCH(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json()) as {
      name?: string;
      age?: number | string | null;
      weightKg?: number | string | null;
      goalWeightKg?: number | string | null;
      whatsappNumber?: string;
    };

    const name = (body.name || "").trim();
    const whatsappNumber = normalizeWhatsAppNumber(body.whatsappNumber || "");

    if (!name || !whatsappNumber || whatsappNumber.length < 10) {
      return NextResponse.json(
        { error: "Name and valid WhatsApp number are required." },
        { status: 400 }
      );
    }

    user.name = name;
    user.whatsappNumber = whatsappNumber;
    if (body.age === "" || body.age === null) {
      user.age = undefined;
    } else if (body.age !== undefined) {
      const parsedAge = Number(body.age);
      if (!Number.isNaN(parsedAge)) user.age = parsedAge;
    }

    if (body.weightKg === "" || body.weightKg === null) {
      user.weightKg = undefined;
    } else if (body.weightKg !== undefined) {
      const parsedWeight = Number(body.weightKg);
      if (!Number.isNaN(parsedWeight) && parsedWeight > 0) {
        if (user.weightKg !== parsedWeight) {
          user.weightHistory = [
            ...(user.weightHistory || []),
            { weightKg: parsedWeight, recordedAt: new Date() },
          ];
        }
        user.weightKg = parsedWeight;
      }
    }

    if (body.goalWeightKg === "" || body.goalWeightKg === null) {
      user.goalWeightKg = undefined;
    } else if (body.goalWeightKg !== undefined) {
      const parsedGoal = Number(body.goalWeightKg);
      if (!Number.isNaN(parsedGoal) && parsedGoal > 0) {
        user.goalWeightKg = parsedGoal;
      }
    }

    user.profileCompleted = true;
    await user.save();

    return NextResponse.json({
      ok: true,
      user: {
        id: String(user._id),
        name: user.name,
        email: user.email,
        age: user.age ?? null,
        weightKg: user.weightKg ?? null,
        goalWeightKg: user.goalWeightKg ?? null,
        whatsappNumber: user.whatsappNumber,
      },
    });
  } catch (error) {
    console.error("Update member profile error:", error);
    return NextResponse.json(
      { error: "Failed to update profile." },
      { status: 500 }
    );
  }
}
