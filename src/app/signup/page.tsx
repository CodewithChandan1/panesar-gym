import React from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { resolvePostAuthPath } from "@/lib/constants";
import { SignupClient } from "@/components/SignupClient";

export const dynamic = "force-dynamic";

export default async function SignupPage() {
  const session = await getSession();
  if (session) {
    redirect(resolvePostAuthPath(session.role, session.profileCompleted));
  }

  return <SignupClient />;
}
