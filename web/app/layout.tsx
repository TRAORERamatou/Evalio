import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "./_components/ThemeProvider";
import { ThemeScript } from "./_components/ThemeScript";
import { ToastProvider } from "./_components/ToastProvider";
import { I18nProvider } from "./_components/I18nProvider";

/* L'URL publique peut être fournie par l'environnement ; sinon on reste sur
   localhost pour que les URLs OpenGraph relatives restent valides en local. */
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Evalio — L'app étudiante pour vos évaluations en classe",
  description:
    "Téléchargez l'app étudiante Evalio (APK v1.0.0) : timing serveur, focus protégé, grading et résultats tracés. Espace enseignant sur le web.",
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
    type: "website",
    locale: "fr_FR",
    url: "/",
    siteName: "Evalio",
    title: "Evalio — L'app étudiante pour vos évaluations en classe",
    description:
      "Timing serveur, focus protégé et résultats tracés : téléchargez l'APK étudiant Evalio.",
    images: ["/og-image.png"],
  },
  twitter: {
    card: "summary_large_image",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body>
        <I18nProvider>
          <ThemeProvider>
            <ToastProvider>{children}</ToastProvider>
          </ThemeProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
