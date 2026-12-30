import { notFound } from "next/navigation";
import DashboardWorkspace, { type WorkspaceSection } from "@/components/DashboardWorkspace";
import { getCookieUser } from "@/lib/auth";

const routeSections: Record<string, WorkspaceSection> = {
  cases: "Cases",
  clients: "Clients",
  hearings: "Hearings",
  calendar: "Calendar",
  reports: "Reports",
  users: "Users",
  settings: "Settings",
};

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(routeSections).map((section) => ({ section }));
}

export default async function WorkspaceRoute({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  const workspaceSection = routeSections[section];

  if (!workspaceSection) notFound();
  const user = await getCookieUser();
  if (!user) notFound();

  return <DashboardWorkspace section={workspaceSection} user={user} />;
}
