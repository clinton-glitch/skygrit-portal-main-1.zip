import { useCallback, useEffect, useState } from "react";
import { api } from "./api";

export type Loaded<T> = ReturnType<typeof useData<T>>;

/* Loads data for a page and can load it again after a change. While needed is false nothing is asked for, so a page
   can wait until a tab or dialog that shows the data is open. */
export function useData<T>(path: string, needed = true) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const reload = useCallback(() => {
    setLoading(true);
    return api.get<T>(path).then((d) => { setData(d); setError(""); }, (e: Error) => setError(e.message)).finally(() => setLoading(false));
  }, [path]);

  useEffect(() => {
    if (!needed) return;
    let live = true;
    api.get<T>(path).then((d) => { if (live) { setData(d); setError(""); } }, (e: Error) => { if (live) setError(e.message); });
    return () => { live = false; };
  }, [path, needed]);

  return { data, setData, error, loading, reload };
}
