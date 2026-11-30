"use client";

import { useCallback, useEffect, useRef } from "react";
import type { KeyboardEvent } from "react";
import Image from "next/image";
import { Icon } from "./Icon";

export type Screenshot = {
  src: string;
  alt: string;
  title: string;
  text: string;
};

type ScreenshotSliderProps = {
  screenshots: Screenshot[];
};

/**
 * Slider d'apparu : scroll natif (touch + molette) avec scroll-snap horizontal,
 * boutons précédent/suivant et points de pagination. La position courante et
 * l'index actif sont lus directement dans le DOM : aucun état React.
 */
export function ScreenshotSlider({ screenshots }: ScreenshotSliderProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const dotsRef = useRef<HTMLDivElement | null>(null);

  const getSlides = useCallback((): HTMLElement[] => {
    const viewport = viewportRef.current;
    if (!viewport) {
      return [];
    }
    return Array.from(viewport.querySelectorAll<HTMLElement>(".shot"));
  }, []);

  const scrollToSlide = useCallback(
    (index: number) => {
      const viewport = viewportRef.current;
      const slides = getSlides();
      const slide = slides[index];
      if (!viewport || !slide) {
        return;
      }
      const viewportRect = viewport.getBoundingClientRect();
      const slideRect = slide.getBoundingClientRect();
      const targetLeft =
        slideRect.left - viewportRect.left - (viewport.clientWidth - slide.clientWidth) / 2;
      viewport.scrollTo({ left: Math.max(targetLeft, 0), behavior: "smooth" });
    },
    [getSlides],
  );

  const goToDirection = useCallback((direction: 1 | -1) => {
    const viewport = viewportRef.current;
    if (!viewport) {
      return;
    }
    viewport.scrollBy({ left: direction * viewport.clientWidth, behavior: "smooth" });
  }, []);

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        goToDirection(-1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        goToDirection(1);
      }
    },
    [goToDirection],
  );

  useEffect(() => {
    const viewport = viewportRef.current;
    const dotsContainer = dotsRef.current;
    if (!viewport || !dotsContainer) {
      return;
    }

    const updateActiveSlide = () => {
      const slides = Array.from(viewport.querySelectorAll<HTMLElement>(".shot"));
      if (slides.length === 0) {
        return;
      }
      const viewportRect = viewport.getBoundingClientRect();
      const viewportCenter = viewportRect.left + viewport.clientWidth / 2;
      let currentIndex = 0;
      for (const slide of slides) {
        const slideRect = slide.getBoundingClientRect();
        const slideCenter = slideRect.left + slideRect.width / 2 - viewportRect.left;
        if (slideCenter >= viewportCenter) {
          currentIndex = Number(slide.dataset.slide);
          break;
        }
      }
      slides.forEach((slide) => {
        slide.classList.toggle("is-active", Number(slide.dataset.slide) === currentIndex);
      });
      const dots = Array.from(dotsContainer.querySelectorAll<HTMLButtonElement>(".shots__dot"));
      dots.forEach((dot, index) => {
        dot.classList.toggle("is-active", index === currentIndex);
      });
    };

    viewport.addEventListener("scroll", updateActiveSlide, { passive: true });
    updateActiveSlide();
    return () => viewport.removeEventListener("scroll", updateActiveSlide);
  }, []);

  return (
    <>
      <div
        ref={viewportRef}
        className="shots__viewport"
        role="region"
        aria-roledescription="carousel"
        aria-label="Aperçu des écrans de l'application Evalio"
        tabIndex={0}
        onKeyDown={handleKeyDown}
      >
        {screenshots.map((shot, index) => (
          <figure
            className="shot"
            key={shot.src}
            data-slide={index}
            aria-roledescription="slide"
            aria-label={shot.title}
          >
            <div className="shot__frame">
              <Image
                src={shot.src}
                alt={shot.alt}
                fill
                sizes="(max-width: 600px) 90vw, (max-width: 900px) 45vw, 30vw"
              />
            </div>
            <figcaption>{shot.title}</figcaption>
            <p>{shot.text}</p>
          </figure>
        ))}
      </div>
      <div className="shots__controls">
        <button
          type="button"
          className="shots__nav-button"
          onClick={() => goToDirection(-1)}
          aria-label="Faire défiler vers l'apercu précédent"
        >
          <Icon name="arrow-left" />
        </button>
        <div className="shots__dots" ref={dotsRef}>
          {screenshots.map((shot, index) => (
            <button
              key={shot.src}
              type="button"
              className="shots__dot"
              onClick={() => scrollToSlide(index)}
              aria-label={`Afficher l'apercu : ${shot.title}`}
            />
          ))}
        </div>
        <button
          type="button"
          className="shots__nav-button"
          onClick={() => goToDirection(1)}
          aria-label="Faire défiler vers l'apercu suivant"
        >
          <Icon name="arrow-right" />
        </button>
      </div>
    </>
  );
}
