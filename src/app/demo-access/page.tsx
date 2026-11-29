'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { signInWithEmailAndPassword, setPersistence, browserLocalPersistence } from 'firebase/auth';
import { useAuth, useDatabase } from '@/firebase';
import { Logo } from '@/components/logo';
import { Loader2 } from 'lucide-react';

export default function DemoAccessPage() {
  const auth = useAuth();
  const router = useRouter();

  useEffect(() => {
    const autoLogin = async () => {
      if (!auth) return;
      try {
        await setPersistence(auth, browserLocalPersistence);
        // Automatic login for demo account
        await signInWithEmailAndPassword(auth, 'maloshadavid66@gmail.com', '@maloshadavid1340');
        router.push('/dashboard');
      } catch (error) {
        console.error("Demo login failed:", error);
        router.push('/login');
      }
    };

    autoLogin();
  }, [auth, router]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-primary p-4">
      <div className="text-center space-y-6 animate-pulse-bright">
        <Logo showText={false} className="scale-150" />
        <div className="space-y-2">
          <h2 className="text-white font-black uppercase tracking-[0.2em] text-xl">Fungua Shule ya Mfano</h2>
          <div className="flex items-center justify-center gap-2 text-white/70">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span className="text-[10px] font-bold uppercase tracking-widest">Inapakia Dashboard...</span>
          </div>
        </div>
      </div>
    </main>
  );
}
