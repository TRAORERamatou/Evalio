import type { Metadata } from "next";
import { StudentShell } from "./_components/shell";
import "./student.css";

export const metadata: Metadata = {
  title: "Espace étudiant — Evalio",
  description: "Cours, tentatives, résultats et réclamations : l'espace web des étudiants Evalio.",
};

export default function StudentLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <StudentShell>{children}</StudentShell>;
}
