'use client';

import { ApplicationDetailPanel } from '@/components/ApplicationDetailPanel';
import { Maximize2, X } from 'lucide-react';
import Link from 'next/link';

interface ApplicationDrawerProps {
  applicationId: string | null;
  onClose: () => void;
  onUpdated: () => void;
}

export function ApplicationDrawer({
  applicationId,
  onClose,
  onUpdated,
}: ApplicationDrawerProps) {
  if (!applicationId) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40">
      <div className="bg-white w-full max-w-2xl h-full overflow-y-auto shadow-2xl flex flex-col">
        <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-3.5 flex items-center justify-between gap-3">
          <h2 className="font-bold text-base text-slate-900">
            Application Details
          </h2>
          <div className="flex items-center gap-2">
            <Link
              href={`/applications/${applicationId}`}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              Full Page
            </Link>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 flex-1">
          <ApplicationDetailPanel
            applicationId={applicationId}
            onUpdated={onUpdated}
            onDeleted={onClose}
          />
        </div>
      </div>
    </div>
  );
}
