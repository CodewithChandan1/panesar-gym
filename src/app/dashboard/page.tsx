import React from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { MemberDashboardClient } from "@/components/MemberDashboardClient";

export const dynamic = "force-dynamic";

export default async function MemberDashboardPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (!session.profileCompleted && session.role !== "owner") {
    redirect("/complete-profile");
  }
  return <MemberDashboardClient />;
}
