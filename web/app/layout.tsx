import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Evalio — Quizzes et évaluations pour votre classe",
  description:
    "Evalio : quizzes et évaluations adaptés aux classes. Détection de focus, timing serveur, grading et résultats tracés.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
