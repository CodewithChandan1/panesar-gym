import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import {
  AUTH_COOKIE_NAME,
  cookieOptions,
  generateQrToken,
  signAuthToken,
} from "@/lib/auth";
import { User } from "@/models";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const origin = process.env.NEXT_PUBLIC_APP_URL || url.origin;
  const code = url.searchParams.get("code");

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

  if (!code || !clientId || !clientSecret) {
    return NextResponse.redirect(new URL("/login?error=google_oauth_failed", origin));
  }

  try {
    const redirectUri = `${origin}/api/auth/google/callback`;
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(new URL("/login?error=google_token_error", origin));
    }

    const tokens = (await tokenRes.json()) as { access_token?: string };
    if (!tokens.access_token) {
      return NextResponse.redirect(new URL("/login?error=google_no_token", origin));
    }

    const userInfoRes = await fetch(
      "https://www.googleapis.com/oauth2/v2/userinfo",
      {
        headers: { Authorization: `Bearer ${tokens.access_token}` },
      }
    );

    if (!userInfoRes.ok) {
      return NextResponse.redirect(new URL("/login?error=google_profile_error", origin));
    }

    const profile = (await userInfoRes.json()) as {
      id: string;
      email: string;
      name?: string;
      picture?: string;
    };

    await connectDB();
    await ensureSeeded();

    const email = profile.email.toLowerCase();
    let user = await User.findOne({ $or: [{ googleId: profile.id }, { email }] });

    if (!user) {
      user = await User.create({
        name: profile.name || email.split("@")[0],
        email,
        googleId: profile.id,
        avatarUrl: profile.picture,
        role: "member",
        whatsappNumber: "",
        profileCompleted: false,
        qrToken: generateQrToken(profile.name || "PG"),
      });
    } else {
      if (!user.googleId) user.googleId = profile.id;
      if (!user.avatarUrl && profile.picture) user.avatarUrl = profile.picture;
      await user.save();
    }

    const jwtToken = await signAuthToken({
      userId: String(user._id),
      email: user.email,
      role: user.role,
      name: user.name,
      profileCompleted: user.profileCompleted,
    });

    const rawState = url.searchParams.get("state") || "";
    const safeNext =
      rawState.startsWith("/") && !rawState.startsWith("//") ? rawState : "";

    // First Google login -> complete-profile gate; subsequent logins -> straight to target or dashboard
    const targetPath = !user.profileCompleted && user.role !== "owner"
      ? "/complete-profile"
      : safeNext || (user.role === "owner" ? "/owner" : "/dashboard");

    const response = NextResponse.redirect(new URL(targetPath, origin));
    response.cookies.set(AUTH_COOKIE_NAME, jwtToken, cookieOptions());
    return response;
  } catch (error) {
    console.error("Google OAuth callback error:", error);
    return NextResponse.redirect(new URL("/login?error=google_callback_exception", origin));
  }
}
