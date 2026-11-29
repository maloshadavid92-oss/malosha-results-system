
import { cn } from '@/lib/utils';

export function Logo({ className, logoUrl, schoolName, showText = true }: { className?: string; logoUrl?: string; schoolName?: string; showText?: boolean }) {
  const url = logoUrl || "https://i.imgur.com/2zHHfrt.jpeg";
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-2 text-xl font-bold text-primary font-headline',
        className
      )}
    >
      <div className="relative w-32 h-32 rounded-full overflow-hidden shadow-xl border-4 border-white ring-4 ring-primary/10">
        <img
          src={url}
          alt="Malosha Results System Logo"
          className="w-full h-full object-cover rounded-full"
          crossOrigin="anonymous"
        />
      </div>
      {showText && (
        <span className="group-data-[collapsible=icon]:hidden text-center max-w-[200px] leading-tight text-[#4a148c] uppercase font-black text-sm tracking-tighter">
          {schoolName || 'MRS'}
        </span>
      )}
    </div>
  );
}
