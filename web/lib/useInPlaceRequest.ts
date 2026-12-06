"use client";

import { useEffect, useRef, useState } from "react";
import { clientFetch } from "./client";

export function pushViewUrl(url: string) {
  if (window.location.pathname + window.location.search !== url) {
    window.history.pushState(null, "", url);
  }
}

export function useInPlaceRequest<T>(url: string, initialUrl: string, initialData: T) {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{ url: string; revision: number; data?: T; error?: string } | null>(null);
  const requested = useRef(false);

  useEffect(() => {
    if (url === initialUrl && revision === 0 && !requested.current) return;
    requested.current = true;
    const controller = new AbortController();
    clientFetch<T>(url, { signal: controller.signal, cache: "no-store" }).then(
      (data) => {
        if (!controller.signal.aborted) setResult({ url, revision, data });
      },
      (error: unknown) => {
        if (!controller.signal.aborted) {
          const message = error instanceof Error && error.message ? error.message : "Request failed";
          setResult((previous) => ({ url, revision, data: previous?.data, error: message }));
        }
      },
    );
    return () => controller.abort();
  }, [url, initialUrl, revision]);

  const current = result?.url === url && result.revision === revision;
  return {
    data: result?.data ?? initialData,
    pending: !current && (url !== initialUrl || revision > 0 || result !== null),
    error: current ? result.error : undefined,
    refresh: () => setRevision((value) => value + 1),
  };
}
