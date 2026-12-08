import { PwaRegistrar } from '@/components/PwaRegistrar';
import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Job Application Tracker Portal',
  description:
    'Track job applications, stages, tasks, reminders, and JD skill match.',
  manifest: '/manifest.json',
};

export const viewport: Viewport = {
  themeColor: '#4f46e5',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        {children}
        <PwaRegistrar />
      </body>
    </html>
  );
}
