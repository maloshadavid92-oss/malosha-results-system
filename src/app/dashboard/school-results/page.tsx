'use client';

import { ResultsViewer } from './components/results-viewer';

export default function SchoolResultsPage() {
  return (
    <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 min-w-0 min-h-screen" style={{ backgroundColor: 'hsl(var(--sidebar-background))' }}>
      <div className="w-full max-w-7xl mx-auto">
        <div className="flex items-center no-print">
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl font-headline text-sidebar-foreground">
            School Results Analysis
          </h1>
        </div>
        <div className="mt-4 md:mt-8">
          <ResultsViewer />
        </div>
      </div>
    </main>
  );
}
