"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Icon, type IconName } from "@/components/Icon";
import type { SessionUser } from "@/lib/auth";

const navigation: { label: string; icon: IconName; href: string }[] = [
  { label: "Dashboard", icon: "grid", href: "/dashboard" },
  { label: "Cases", icon: "briefcase", href: "/dashboard/cases" },
  { label: "Clients", icon: "users", href: "/dashboard/clients" },
  { label: "Hearings", icon: "gavel", href: "/dashboard/hearings" },
  { label: "Calendar", icon: "calendar", href: "/dashboard/calendar" },
  { label: "Reports", icon: "chart", href: "/dashboard/reports" },
  { label: "Users", icon: "users", href: "/dashboard/users" },
  { label: "Settings", icon: "settings", href: "/dashboard/settings" },
];

export default function DashboardShell({ children, user }: { children: ReactNode; user: SessionUser }) {
  const isAdmin = user.role === "admin" || user.accessLevel === "admin";
  const [menuOpen, setMenuOpen] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const pathname = usePathname();
  const router = useRouter();
  const canNavigateTo = (label: string) => {
    if (isAdmin || label === "Dashboard") return true;
    if (label === "Users" || label === "Settings") return false;
    if (label === "Cases" || label === "Hearings") return user.permissions.casesView ?? user.permissions.cases ?? false;
    if (label === "Clients") return user.permissions.clientsView ?? user.permissions.clients ?? false;
    if (label === "Reports") return user.permissions.reportsView ?? user.permissions.reports ?? false;
    if (label === "Calendar") return user.permissions.calendarView ?? user.permissions.calendar ?? false;
    return false;
  };

  async function handleLogout() {
    setLogoutError("");
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) {
        setLogoutError("Sign out failed. Please try again.");
        return;
      }
      router.replace("/");
      router.refresh();
    } catch {
      setLogoutError("Unable to reach the sign-out service.");
    }
  }

  return (
    <div className="dashboard-shell">
      <aside className={`sidebar${menuOpen ? " sidebar-open" : ""}`}>
        <Image
          className="sidebar-justice-art"
          src="/lady-justice.png"
          alt=""
          aria-hidden="true"
          width={768}
          height={1152}
          sizes="270px"
        />
        <Link className="sidebar-brand" href="/dashboard" aria-label="Advocate Case Manager home" onClick={() => setMenuOpen(false)}>
          <Image className="brand-logo sidebar-logo" src="/advocate-case-manager-logo.png" alt="Advocate Case Manager" width={840} height={768} />
        </Link>
        <div className="sidebar-rule"><span /></div>
        <nav className="side-nav" aria-label="Main navigation">
          {navigation.filter((item) => canNavigateTo(item.label)).map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                className={`side-nav-link${active ? " active" : ""}`}
                href={item.href}
                key={item.label}
                aria-current={active ? "page" : undefined}
                onClick={() => setMenuOpen(false)}
              >
                <Icon name={item.icon} size={17} /><span>{item.label}</span>
                {item.label === "Hearings" && <span className="nav-count">6</span>}
              </Link>
            );
          })}
        </nav>
        <div className="sidebar-spacer" />
      </aside>

      <div className="dashboard-main">
        <header className="topbar">
          <button className="icon-button mobile-menu-button" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation" aria-expanded={menuOpen}>
            <Icon name="menu" />
          </button>
          <div className="topbar-welcome">
            <strong>Welcome, {user.name}</strong>
            <span className="role-badge"><span aria-hidden="true">♛</span> {isAdmin ? "Admin" : user.role}</span>
          </div>
          <div className="topbar-actions">
            <Image className="india-flag" src="/india-flag.png" alt="Indian flag" width={1130} height={770} sizes="46px" />
            <button className="icon-button notification-button" aria-label="Notifications">
              <Icon name="bell" size={19} /><span className="notification-count">1</span>
            </button>
            <div className="profile-chip">
              <span className="avatar">{user.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}</span>
              <span><strong>{user.name}</strong><small>{user.role}</small></span>
              <Icon name="chevron-down" size={16} />
            </div>
            <button className="icon-button" type="button" aria-label="Sign out" title="Sign out" onClick={handleLogout}>
              <Icon name="logout" size={17} />
            </button>
          </div>
        </header>
        {logoutError && <p className="dashboard-auth-error" role="alert">{logoutError}</p>}

        <main className="dashboard-content">
          {children}
          <footer className="dashboard-footer"><span>© 2026 Advocate Case Manager</span><span>Made for a more considered practice <span className="footer-dot">·</span> Workspace support</span></footer>
        </main>
      </div>
      {menuOpen && <button className="sidebar-backdrop" onClick={() => setMenuOpen(false)} aria-label="Close navigation" />}
    </div>
  );
}
