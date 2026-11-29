'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Download, X, Smartphone } from 'lucide-react';
import { cn } from '@/lib/utils';

export function PWAInstallPrompt() {
    const [show, setShow] = useState(false);
    const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
    const [isInstalled, setIsInstalled] = useState(false);

    useEffect(() => {
        // Check if already installed
        if (window.matchMedia('(display-mode: standalone)').matches) {
            setIsInstalled(true);
            return;
        }

        const handler = (e: any) => {
            // Prevent Chrome 67 and earlier from automatically showing the prompt
            e.preventDefault();
            // Stash the event so it can be triggered later.
            setDeferredPrompt(e);
            
            // Initial show
            setShow(true);
        };

        const appInstalledHandler = () => {
            setDeferredPrompt(null);
            setIsInstalled(true);
            setShow(false);
            console.log('PWA was installed');
        };

        window.addEventListener('beforeinstallprompt', handler);
        window.addEventListener('appinstalled', appInstalledHandler);

        // "Disturb every minute" logic
        const interval = setInterval(() => {
            const isStandalone = window.matchMedia('(display-mode: standalone)').matches;
            if (!isStandalone && !isInstalled && deferredPrompt) {
                setShow(true);
            }
        }, 60000); // 60 seconds = 1 minute

        return () => {
            window.removeEventListener('beforeinstallprompt', handler);
            window.removeEventListener('appinstalled', appInstalledHandler);
            clearInterval(interval);
        };
    }, [deferredPrompt, isInstalled]);

    const handleInstall = async () => {
        if (!deferredPrompt) return;

        // Show the install prompt
        deferredPrompt.prompt();

        // Wait for the user to respond to the prompt
        const { outcome } = await deferredPrompt.userChoice;
        console.log(`User response to the install prompt: ${outcome}`);
        
        // We've used the prompt, and can't use it again, throw it away
        setDeferredPrompt(null);
        setShow(false);
    };

    if (isInstalled || !show || !deferredPrompt) return null;

    return (
        <div className="fixed top-4 left-4 right-4 z-[9999] animate-in slide-in-from-top-6 duration-700 pointer-events-none">
            <div className="max-w-md mx-auto bg-slate-900 text-white p-4 rounded-[2rem] shadow-[0_20px_50px_rgba(0,0,0,0.5)] flex items-center justify-between border-2 border-primary/50 backdrop-blur-xl pointer-events-auto">
                <div className="flex items-center gap-4">
                    <div className="bg-primary/20 p-2.5 rounded-2xl border border-primary/30 animate-pulse">
                        <Smartphone className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                        <p className="text-xs font-black uppercase tracking-widest text-primary">App ya MRS</p>
                        <p className="text-[10px] font-bold text-slate-300">Sakinisha App kwa matumizi bora!</p>
                    </div>
                </div>
                
                <div className="flex items-center gap-2">
                    <Button 
                        onClick={handleInstall} 
                        size="sm" 
                        className="bg-primary hover:bg-primary/90 text-white font-black rounded-full h-9 px-6 shadow-lg shadow-primary/20 transition-all hover:scale-105 active:scale-95"
                    >
                        INSTALL
                    </Button>
                    <button 
                        onClick={() => setShow(false)}
                        className="h-8 w-8 flex items-center justify-center rounded-full hover:bg-white/10 text-slate-500 transition-colors"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>
            </div>
        </div>
    );
}
