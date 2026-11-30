"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchAdmin, type AdminResult } from "../../../lib/admin";

/**
 * Charge une ressource /admin via apiFetch avec repli démonstration.
 * `refresh()` rejoue la lecture après une mutation locale.
 */
export function useAdminResource<T>(
  path: string,
  normalize: (raw: unknown) => T | null,
  demo: () => T,
) {
  const [result, setResult] = useState<AdminResult<T> | null>(null);
  const [loading, setLoading] = useState(true);
  const [version, setVersion] = useState(0);

  const refresh = useCallback(() => setVersion((value) => value + 1), []);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    // Les fonctions normalize/demo sont propres à la page et stables pendant son cycle de vie.
    void fetchAdmin<T>(path, normalize, demo).then((next) => {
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
