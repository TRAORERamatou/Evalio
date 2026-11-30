"use client";

import { useReveal } from "../../hooks/useReveal";

/**
 * Hôte d'effets de la landing : branche l'IntersectionObserver qui révèle les
 * sections via les attributs `data-reveal` / `data-reveal-delay`. Aucun nœud
 * visuel n'est rendu.
 */
export function LandingScrollReveal() {
  useReveal();
  return null;
}
