"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchSuper, type SuperResult } from "../../../lib/super-admin";

/**
 * Charge une ressource /super via apiFetch avec repli démonstration.
 * `refresh()` permet de rejouer la lecture après une mutation.
 */
export function useSuperResource<T>(
  path: string,
  normalize: (raw: unknown) => T | null,
  demo: () => T,
) {
  const [result, setResult] = useState<SuperResult<T> | null>(null);
  const [loading, setLoading] = useState(true);
  const [version, setVersion] = useState(0);

  const refresh = useCallback(() => setVersion((value) => value + 1), []);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    // Les fonctions normalize/demo sont propres à la page et stables pendant son cycle de vie.
    void fetchSuper<T>(path, normalize, demo).then((next) => {
      if (!alive) return;
      setResult(next);
      setLoading(false);
    });
    return () => { alive = false; };
  }, [path, version]);

  return {
    data: result?.value ?? null,
    loading,
    source: result?.source ?? "idle",
    notice: result?.notice ?? "",
    refresh,
  };
}
