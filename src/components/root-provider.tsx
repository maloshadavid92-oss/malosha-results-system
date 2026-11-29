'use client';

import { useState, useEffect } from 'react';
import { SplashScreen } from './splash-screen';
import { FirebaseClientProvider } from '@/firebase/client-provider';
import { PWAInstallPrompt } from './pwa-install-prompt';

export function RootProvider({ children }: { children: React.ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // We remove the artificial delay to prevent the "dark flash" the user mentioned.
    // The splash screen will now only show for the minimum time required for hydration.
    setIsLoading(false);
  }, []);

  return (
    <>
      <SplashScreen isVisible={isLoading} />
      <PWAInstallPrompt />
      <FirebaseClientProvider>
          {children}
      </FirebaseClientProvider>
    </>
  );
}
