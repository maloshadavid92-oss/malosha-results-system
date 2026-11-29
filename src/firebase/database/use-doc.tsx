'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { onValue, DatabaseReference } from 'firebase/database';

type ObjectHookResponse<T> = {
  data: (T & { id: string }) | null;
  loading: boolean;
  error: Error | null;
};

export function useObject<T>(
  dbRef: DatabaseReference | null
): ObjectHookResponse<T> {
  const [data, setData] = useState<(T & { id: string }) | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);
  
  const lastPath = useRef<string | null>(null);

  useEffect(() => {
    const currentPath = dbRef?.toString() || null;

    if (!dbRef) {
      setData(null);
      setLoading(false);
      lastPath.current = null;
      return;
    }

    if (currentPath !== lastPath.current) {
        setLoading(true);
        lastPath.current = currentPath;
    }

    const unsubscribe = onValue(dbRef,
      (snapshot) => {
        if (snapshot.exists()) {
            const val = snapshot.val();
            const newData = { id: snapshot.key as string, ...val };
            setData(newData as (T & { id: string }));
        } else {
            setData(null);
        }
        setLoading(false);
      },
      (err) => {
        console.error("RTDB useObject Error:", err);
        setError(err as Error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [dbRef]);

  return useMemo(() => ({ data, loading, error }), [data, loading, error]);
}
