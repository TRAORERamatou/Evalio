import type { Metadata } from "next";
import { AuthIcon } from "./_components/AuthIcon";
import { BrandLogo } from "../_components/BrandLogo";
import "./auth.css";

export const metadata: Metadata = {
  title: "Portail Evalio — Connexion et inscription",
  description:
    "Un seul portail pour les étudiants, enseignants et administrateurs Evalio.",
};

/** Coquille commune aux trois écrans du portail (SH-02, SH-03 et SH-04). */
export default function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <main className="auth-main">
      <div className="auth-portal">
        <span className="auth-logo">
          <BrandLogo width={220} height={68} priority />
        </span>
        {children}
        <p className="auth-security">
          <AuthIcon name="shield" />
          Authentification académique sécurisée
        </p>
      </div>
    </main>
  );
}
