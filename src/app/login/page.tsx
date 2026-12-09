import React from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { resolvePostAuthPath } from "@/lib/constants";
import { LoginClient } from "@/components/LoginClient";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const session = await getSession();
  if (session) {
    const resolved = await searchParams;
    const rawNext = resolved?.next || "";
    const safeNext =
      rawNext.startsWith("/") &&
      !rawNext.startsWith("//") &&
      !rawNext.startsWith("/login") &&
      !rawNext.startsWith("/signup")
        ? rawNext
        : "";
    const target =
      safeNext || resolvePostAuthPath(session.role, session.profileCompleted);
    redirect(target);
  }

  return <LoginClient />;
}
