'use client';

import { useEffect, useState, useMemo } from 'react';
import { type User, onAuthStateChanged } from 'firebase/auth';
import { useAuth } from '..';

export function useUser() {
  const auth = useAuth();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!auth) {
      setLoading(false);
      return;
    }
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [auth]);

  return useMemo(() => ({ user, loading }), [user, loading]);
}
