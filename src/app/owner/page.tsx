import React from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { OwnerDashboardClient } from "@/components/OwnerDashboardClient";

export const dynamic = "force-dynamic";

export default async function OwnerDashboardPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (session.role !== "owner") {
    redirect("/dashboard");
  }
  return <OwnerDashboardClient />;
}
