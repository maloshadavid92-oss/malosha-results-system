'use client';

import { BookCopy } from 'lucide-react';

export default function ParentMeetingsPage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-4 md:gap-8 md:p-8 text-center" style={{ backgroundColor: 'hsl(var(--sidebar-background))' }}>
        <BookCopy className="mx-auto h-16 w-16 text-muted-foreground" />
        <h1 className="mt-4 text-2xl font-bold tracking-tight md:text-3xl font-headline text-sidebar-foreground">
            Parent Meeting Records
        </h1>
        <p className="mt-2 text-lg text-muted-foreground">Coming Soon</p>
        <p className="text-sm text-muted-foreground">This feature is under construction.</p>
    </main>
  );
}
