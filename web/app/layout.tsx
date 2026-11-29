import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Evalio — Quizzes et évaluations pour votre classe",
  description:
    "Evalio : quizzes et évaluations adaptés aux classes. Détection de focus, timing serveur, grading et résultats tracés.",
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/favicon-16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-64.png", sizes: "64x64", type: "image/png" },
    ],
    apple: "/favicon-256.png",
  },
  openGraph: {
    title: "Evalio — Quizzes et évaluations pour votre classe",
    description: "Quizzes et évaluations adaptés aux classes.",
    images: ["/og-image.png"],
  },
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
