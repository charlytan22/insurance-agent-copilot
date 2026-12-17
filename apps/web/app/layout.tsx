import { hasSession } from "@/lib/crm";
import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Insurance Agent Copilot", template: "%s · Insurance Agent Copilot" },
  description: "CRM dan pengingat follow-up untuk agen asuransi independen.",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body><AppShell live={await hasSession()}>{children}</AppShell></body>
    </html>
  );
}
