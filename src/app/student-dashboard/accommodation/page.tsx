'use client';

import { BedDouble } from 'lucide-react';

export default function AccommodationPage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-4 md:gap-8 md:p-8 text-center" style={{ backgroundColor: 'hsl(var(--sidebar-background))' }}>
        <BedDouble className="mx-auto h-16 w-16 text-muted-foreground" />
        <h1 className="mt-4 text-2xl font-bold tracking-tight md:text-3xl font-headline text-sidebar-foreground">
            Accommodation
        </h1>
        <p className="mt-2 text-lg text-muted-foreground">Coming Soon</p>
        <p className="text-sm text-muted-foreground">This feature is under construction.</p>
    </main>
  );
}
