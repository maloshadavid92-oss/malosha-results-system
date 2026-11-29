'use client';

import { useEffect, useState } from 'react';
import { Logo } from '@/components/logo';
import { cn } from '@/lib/utils';

interface SplashScreenProps {
  isVisible: boolean;
  message?: string;
}

export function SplashScreen({ isVisible, message }: SplashScreenProps) {
  const [schoolName, setSchoolName] = useState('');
  const [shouldRender, setShouldRender] = useState(isVisible);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const storedName = localStorage.getItem('last_school_name');
      if (storedName) setSchoolName(storedName);
    }
  }, []);

  // Ensure we don't block clicks after the fade-out transition by unmounting after delay
  useEffect(() => {
    if (isVisible) {
      setShouldRender(true);
    } else {
      const timer = setTimeout(() => {
        setShouldRender(false);
      }, 800); // Wait for the transition to finish
      return () => clearTimeout(timer);
    }
  }, [isVisible]);

  if (!shouldRender && !isVisible) return null;

  const displayMessage = message || (schoolName ? `WELCOME TO ${schoolName}` : "WELCOME TO MALOSHA RESULTS SYSTEM MRS");

  return (
    <div
      className={cn(
        'fixed inset-0 z-[9999] flex items-center justify-center bg-background transition-opacity duration-700 ease-in-out',
        !isVisible ? 'opacity-0 pointer-events-none' : 'opacity-100 pointer-events-auto'
      )}
    >
      <div className="flex flex-col items-center justify-center h-full w-full space-y-10 px-6 text-center">
        {/* Animated Logo Wrapper */}
        <div className="animate-in fade-in zoom-in duration-1000 ease-out fill-mode-forwards">
            <div className="animate-pulse-bright scale-125 md:scale-[1.5]">
              <Logo showText={false} />
            </div>
        </div>
        
        {/* Animated Text Section */}
        <div className="space-y-4 animate-in fade-in slide-in-from-bottom-6 duration-1000 delay-300 fill-mode-forwards">
            <div className="space-y-2">
                <h2 className="text-primary font-black uppercase tracking-[0.25em] text-sm md:text-xl lg:text-2xl max-w-3xl leading-tight">
                  {displayMessage}
                </h2>
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.5em] opacity-50">
                  Digital Academic Ledger
                </p>
            </div>
            
            {/* Professional Loading Bar */}
            <div className="h-1 w-32 bg-primary/10 mx-auto rounded-full overflow-hidden">
                <div className="h-full bg-primary w-full animate-progress-glow origin-left"></div>
            </div>
        </div>
      </div>
      
      <style jsx global>{`
        @keyframes progress-glow {
          0% { transform: scaleX(0); opacity: 0.5; }
          50% { transform: scaleX(0.7); opacity: 1; }
          100% { transform: scaleX(1); opacity: 0.5; }
        }
        .animate-progress-glow {
          animation: progress-glow 2s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
}
