
import { InteractiveResultEntry } from './components/interactive-result-entry';

export default function ResultsPage() {
  return (
    <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8" style={{ backgroundColor: 'hsl(var(--sidebar-background))' }}>
      <div className="w-full max-w-7xl mx-auto">
        <div className="flex items-center">
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl font-headline text-sidebar-foreground">
            Manage Student Results
          </h1>
        </div>
        <div className="mt-4 md:mt-8">
          <InteractiveResultEntry />
        </div>
      </div>
    </main>
  );
}
