"use client";

/** Hook de lecture partagé : chargement API puis repli démonstration explicite. */

import { useEffect, useState } from "react";
import { fetchStudent, type StudentResource } from "../../../lib/student";

interface ResourceState<T> {
  data: T | null;
  loading: boolean;
  source: "api" | "demo" | null;
  notice: string;
}

export function useStudentResource<T>(
  path: string,
  demoValue: T,
  normalize?: (raw: unknown) => T,
): ResourceState<T> {
  const [state, setState] = useState<ResourceState<T>>({
    data: null,
    loading: true,
    source: null,
    notice: "",
  });

  useEffect(() => {
    let alive = true;
    setState((previous) => ({ ...previous, loading: true }));
    void fetchStudent<T>(path, demoValue, normalize).then((result: StudentResource<T>) => {
      if (!alive) return;
      setState({ data: result.data, loading: false, source: result.source, notice: result.notice });
    });
    return () => {
      alive = false;
    };
    // demoValue et normalize sont constants pour chaque écran (constantes de module).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path]);

  return state;
}
