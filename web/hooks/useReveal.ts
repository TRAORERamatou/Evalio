"use client";

import { useEffect } from "react";

type UseRevealOptions = {
  /** Sélecteur CSS des éléments à révéler. Par défaut : `[data-reveal]`. */
  selector?: string;
};

/**
 * Révèle les éléments marqués `data-reveal` (et leur délai via
 * `data-reveal-delay`, en millisecondes) dès qu'ils entrent dans le viewport.
 *
 * L'IntersectionObserver observe les nœuds correspondants, ajoute la classe
 * `is-revealed` au nœud qui bascule dans le viewport, puis se déconnecte de lui.
 * En `prefers-reduced-motion`, les éléments sont révélés immédiatement.
 */
export function useReveal({ selector = "[data-reveal]" }: UseRevealOptions = {}) {
  useEffect(() => {
    const elements = Array.from(document.querySelectorAll<HTMLElement>(selector));
    if (elements.length === 0) {
      return;
    }

    const reveal = (element: HTMLElement) => {
      const delay = Number(element.dataset.revealDelay ?? 0);
      element.style.transitionDelay = `${delay}ms`;
      element.classList.add("is-revealed");
    };

    if (window.matchMedia("(prefers-reduced-motion: no-preference)").matches) {
      elements.forEach(reveal);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            reveal(entry.target as HTMLElement);
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" },
    );

    elements.forEach((element) => observer.observe(element));

    return () => observer.disconnect();
  }, [selector]);
}
