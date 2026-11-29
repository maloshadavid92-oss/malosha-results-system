import type { Metadata } from 'next';
import './globals.css';
import { cn } from '@/lib/utils';
import { Toaster } from "@/components/ui/toaster"
import { RootProvider } from '@/components/root-provider';


export const metadata: Metadata = {
  title: 'Malosha Results System',
  description: 'A multi-school academic results management system.',
  keywords: ['MRS', 'malosha results system'],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="google-site-verification" content="GbTPk5xPZjlYewEx34lv6SPQ3jsovTnyZCe8-DzEdYQ" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Dancing+Script:wght@400..700&family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <link rel="icon" href="https://i.imgur.com/ChWz98k.png" />
        <link rel="apple-touch-icon" href="https://i.imgur.com/ChWz98k.png" />
        <meta name="theme-color" content="#8a5cf6" />
      </head>
      <body
        className={cn(
          'min-h-screen bg-background font-body antialiased'
        )}
      >
        <RootProvider>
          {children}
        </RootProvider>
        <Toaster />
      </body>
    </html>
  );
}
