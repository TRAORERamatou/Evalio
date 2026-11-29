import type { Metadata } from "next";
import "../teachers/teachers.css";

export const metadata: Metadata = {
  title: "Connexion enseignant — Evalio",
};

export default function LoginLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <main className="teacher-main">{children}</main>;
}
