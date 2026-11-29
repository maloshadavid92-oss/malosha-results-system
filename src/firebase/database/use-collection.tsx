'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { onValue, Query, DataSnapshot } from 'firebase/database';

type ListHookResponse<T> = {
  data: (T & { id: string })[] | null;
  loading: boolean;
  error: Error | null;
};

export function useList<T>(
  q: Query | null
): ListHookResponse<T> {
  const [data, setData] = useState<(T & { id: string })[] | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);

  const lastQueryKey = useRef<string | null>(null);

  useEffect(() => {
    const currentQueryKey = q?.toString() || null;

    if (!q) {
      setData(null);
      setLoading(false);
      lastQueryKey.current = null;
      return;
    }

    if (currentQueryKey !== lastQueryKey.current) {
        setLoading(true);
        lastQueryKey.current = currentQueryKey;
    }

    const unsubscribe = onValue(q,
      (snapshot: DataSnapshot) => {
        if (snapshot.exists()) {
            const list: any[] = [];
            // Use snapshot.forEach to preserve the order returned by the query
            snapshot.forEach((child) => {
                list.push({
                    id: child.key,
                    ...child.val()
                });
            });
            setData(list as (T & { id: string })[]);
        } else {
            setData([]);
        }
        setLoading(false);
      },
      (err: Error) => {
        console.error("RTDB useList Error:", err);
        setError(err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [q]);

  return useMemo(() => ({ data, loading, error }), [data, loading, error]);
}
