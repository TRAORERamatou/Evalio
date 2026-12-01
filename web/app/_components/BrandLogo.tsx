"use client";

import Image from "next/image";
import { useTheme } from "./ThemeProvider";

type Props = {
  variant?: "primary" | "checkmark";
  width: number;
  height: number;
  className?: string;
  priority?: boolean;
};

/** Logo Evalio avec variante light/dark selon le thème actif. */
export function BrandLogo({ variant = "primary", width, height, className, priority }: Props) {
  const { resolved } = useTheme();
  const dark = resolved === "dark";
  const src =
    variant === "checkmark"
      ? dark ? "/assets/logo-checkmark-dark.svg" : "/assets/logo-checkmark.png"
      : dark ? "/assets/logo-primary-dark.svg" : "/assets/logo-primary.png";
  return (
    <Image
      src={src}
      alt="Evalio"
      width={width}
      height={height}
      className={className}
      priority={priority}
    />
  );
}
