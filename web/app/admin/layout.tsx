import type { Metadata } from "next";
import { AdminShell } from "./_components/shell";
import "./admin.css";

export const metadata: Metadata = {
  title: "Espace Admin — Evalio",
  description: "Gestion de l'établissement : structure, enseignants, barème et relevés reçus.",
};

export default function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <AdminShell>{children}</AdminShell>;
}
