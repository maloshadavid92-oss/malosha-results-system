'use client';

import { DirectorChat } from '../components/director-chat';

export default function DirectorChatPage() {
  return (
    <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8" style={{ backgroundColor: 'hsl(var(--sidebar-background))' }}>
      <div className="w-full max-w-4xl mx-auto h-full flex flex-col">
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl font-headline text-sidebar-foreground mb-4">
          Wasiliana na Mkurugenzi
        </h1>
        <DirectorChat />
      </div>
    </main>
  );
}
