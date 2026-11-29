'use client';

import { useState, useEffect } from 'react';
import { FirebaseProvider, initializeFirebase } from '.';

export function FirebaseClientProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [firebase, setFirebase] = useState<
    ReturnType<typeof initializeFirebase> | undefined
  >(undefined);

  useEffect(() => {
    const { firebaseApp, database, auth } = initializeFirebase();
    setFirebase({ firebaseApp, database, auth });
  }, []);

  if (!firebase) {
    return null; // or a loading indicator
  }

  return (
    <FirebaseProvider
      value={firebase}
    >
      {children}
    </FirebaseProvider>
  );
}
