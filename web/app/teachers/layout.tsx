import type { Metadata } from "next";
import { AuthGuard } from "./_components/AuthGuard";
import "./teachers.css";
import "./teachers-extras.css";

export const metadata: Metadata = {
  title: "Espace enseignant — Evalio",
  description: "Correction, délibération et publication des résultats Evalio.",
};

export default function TeachersLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <AuthGuard>{children}</AuthGuard>;
}
