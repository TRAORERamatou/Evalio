import type { Metadata } from "next";

/* La coquille est celle du portail ; seul le titre diffère par URL. */
export { default } from "../auth/layout";

export const metadata: Metadata = {
  title: "Connexion — Evalio",
  description: "Connectez-vous à votre espace d'évaluation académique Evalio.",
};
