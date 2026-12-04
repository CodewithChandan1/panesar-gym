import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const url = new URL(req.url);
  const origin = process.env.NEXT_PUBLIC_APP_URL || url.origin;

  if (!clientId) {
    return NextResponse.redirect(new URL("/login?google_setup=1", origin));
  }

  const redirectUri = `${origin}/api/auth/google/callback`;
  const nextPath = url.searchParams.get("next") || "";
  const safeState =
    nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "";

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    access_type: "offline",
    prompt: "select_account",
    ...(safeState ? { state: safeState } : {}),
  });

  return NextResponse.redirect(
    `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`
  );
}
