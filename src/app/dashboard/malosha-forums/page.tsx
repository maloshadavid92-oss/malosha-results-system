'use client';

import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Globe, Loader2, Maximize2 } from 'lucide-react';
import { Logo } from '@/components/logo';

export default function MaloshaForumsPage() {
  const router = useRouter();

  return (
    <main className="flex h-[calc(100vh_-_4rem)] flex-col bg-white overflow-hidden">
      <header className="p-4 border-b bg-muted/20 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => router.back()}
            className="rounded-full h-10 px-6 font-black uppercase text-[10px] shadow-md border-2"
          >
            <ArrowLeft className="mr-2 h-4 w-4" /> Rudi Nyuma
          </Button>
          <div className="min-w-0">
            <h1 className="text-sm md:text-lg font-black uppercase tracking-tight text-slate-800 truncate">Malosha Forums</h1>
            <p className="text-[9px] font-bold text-primary uppercase tracking-widest">Digital Education Community</p>
          </div>
        </div>
        <Button variant="ghost" size="sm" asChild className="rounded-full bg-primary/10 text-primary h-9 px-4 font-black text-[10px] uppercase">
          <a href="https://maloshaforums.web.app/" target="_blank" rel="noopener noreferrer">
             Fungua Nje <Maximize2 className="ml-2 h-3 w-3" />
          </a>
        </Button>
      </header>

      <div className="flex-1 relative bg-slate-100">
        <div className="absolute inset-0 z-0 flex flex-col items-center justify-center p-10 text-center space-y-6">
          <Logo showText={false} className="opacity-10 scale-150 animate-pulse" />
          <div className="space-y-2">
            <h3 className="text-xl font-black uppercase text-slate-400 tracking-widest">Inapakia Malosha Forums...</h3>
            <p className="text-xs text-slate-400 font-medium">Ukitumia simu, gusa "Fungua Nje" kwa matumizi bora zaidi kama preview isipoonekana.</p>
          </div>
        </div>
        <iframe 
          src="https://maloshaforums.web.app/" 
          className="w-full h-full border-none relative z-10 shadow-inner"
          title="Malosha Forums"
          loading="lazy"
        ></iframe>
      </div>
    </main>
  );
}
