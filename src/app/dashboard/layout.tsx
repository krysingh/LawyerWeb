import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import DashboardShell from "@/components/DashboardShell";
import { getCookieUser } from "@/lib/auth";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const user = await getCookieUser();
  if (!user) redirect("/");
  return <DashboardShell user={user}>{children}</DashboardShell>;
}
