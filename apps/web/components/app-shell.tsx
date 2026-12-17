"use client";

import { BarChart3, CalendarClock, Columns3, LayoutDashboard, Menu, Settings, ShieldCheck, Users, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, type ReactNode } from "react";

const navigation = [
  { href: "/workspace", label: "Workspace agen", title: "Workspace agen", icon: ShieldCheck },
  { href: "/", label: "Overview", title: "Dashboard", icon: LayoutDashboard },
  { href: "/leads", label: "Prospek", title: "Prospek", icon: Users },
  { href: "/pipeline", label: "Pipeline", title: "Pipeline", icon: Columns3 },
  { href: "/follow-ups", label: "Follow-up", title: "Follow-up", icon: CalendarClock },
  { href: "/analytics", label: "Analytics", title: "Analytics", icon: BarChart3 },
  { href: "/settings", label: "Pengaturan", title: "Pengaturan", icon: Settings },
];

export function AppShell({ children, live }: { children: ReactNode; live: boolean }) {
  const pathname = usePathname();
  const drawer = useRef<HTMLDialogElement>(null);
  const active = navigation.find(({ href }) => href === "/" ? pathname === "/" : pathname.startsWith(href + "/") || pathname === href);

  if (pathname === "/workspace/login") {
    return <div className="workspace"><header className="topbar"><Link className="brand" href="/workspace"><ShieldCheck aria-hidden="true"/> Copilot</Link><Link href="/">Demo sintetis</Link></header>
      <main className="content" id="main-content">{children}</main></div>;
  }

  const sidebar = (
    <>
      <Link className="brand" href="/" onClick={() => drawer.current?.close()}>
        <span className="brand-icon"><ShieldCheck size={21} aria-hidden="true" /></span>
        <span><strong>Copilot</strong><small>Insurance CRM</small></span>
      </Link>
      <nav aria-label="Navigasi utama" className="nav-links">
        {navigation.map(({ href, label, icon: Icon }) => (
          <Link
            aria-current={active?.href === href ? "page" : undefined}
            className="nav-link"
            href={href}
            key={href}
            onClick={() => drawer.current?.close()}
          >
            <Icon size={18} aria-hidden="true" />
            {label}
          </Link>
        ))}
      </nav>
      {!live && <div className="sidebar-footer">
        <span className="avatar lilac" aria-hidden="true">AD</span>
        <span><strong>Agen Demo</strong><small>Workspace pribadi</small></span>
      </div>}
    </>
  );

  return (
    <div className="layout">
      <a className="skip-link" href="#main-content">Lewati ke konten</a>
      <aside className="sidebar">{sidebar}</aside>
      <dialog aria-label="Menu navigasi" className="drawer" id="mobile-navigation" ref={drawer}>
        <button aria-label="Tutup menu" className="icon-button drawer-close" onClick={() => drawer.current?.close()}>
          <X size={20} aria-hidden="true" />
        </button>
        {sidebar}
      </dialog>
      <div className="workspace">
        <header className="topbar">
          <div className="topbar-location">
            <button
              aria-controls="mobile-navigation"
              aria-haspopup="dialog"
              aria-label="Buka menu"
              className="icon-button mobile-menu"
              onClick={() => drawer.current?.showModal()}
            >
              <Menu size={21} aria-hidden="true" />
            </button>
            <span>{active?.title ?? "Copilot"}</span>
          </div>
          <span className="demo-label"><span aria-hidden="true" />{live ? "Data akun" : "Demo · data sintetis"}</span>
        </header>
        <main className="content" id="main-content" tabIndex={-1}>{children}</main>
      </div>
    </div>
  );
}
