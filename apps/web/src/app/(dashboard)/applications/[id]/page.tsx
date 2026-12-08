'use client';

import { ApplicationDetailPanel } from '@/components/ApplicationDetailPanel';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';

export default function ApplicationDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const applicationId = params?.id;

  if (!applicationId) return null;

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      <Link
        href="/applications"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Applications
      </Link>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <ApplicationDetailPanel
          applicationId={applicationId}
          onDeleted={() => router.push('/applications')}
        />
      </div>
    </div>
  );
}
