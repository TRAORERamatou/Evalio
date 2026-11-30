import type { Metadata } from "next";
import { SuperAdminShell } from "./_components/shell";
import "./super-admin.css";

export const metadata: Metadata = {
  title: "Console Super Admin — Evalio",
  description: "Supervision multi-établissements : écoles, comptes, invitations et journal d'audit.",
};

export default function SuperAdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <SuperAdminShell>{children}</SuperAdminShell>;
}
