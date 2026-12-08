'use client';

import {
  STAGE_COLORS,
  STAGE_LABELS,
  type ApplicationSummary,
} from '@/types';
import { Calendar, CheckSquare, MapPin } from 'lucide-react';

interface ApplicationsListProps {
  applications: ApplicationSummary[];
  onSelect: (id: string) => void;
}

export function ApplicationsList({
  applications,
  onSelect,
}: ApplicationsListProps) {
  if (applications.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
        No applications match your current search or filter.
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
              <th className="px-4 py-3">Role &amp; Company</th>
              <th className="px-4 py-3">Stage</th>
              <th className="px-4 py-3 hidden sm:table-cell">Location</th>
              <th className="px-4 py-3 hidden md:table-cell">Applied</th>
              <th className="px-4 py-3 text-right">Tasks</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {applications.map((app) => (
              <tr
                key={app.id}
                onClick={() => onSelect(app.id)}
                className="hover:bg-slate-50 cursor-pointer transition"
              >
                <td className="px-4 py-3.5">
                  <p className="font-semibold text-slate-900">{app.role}</p>
                  <p className="text-xs text-slate-500">{app.company.name}</p>
                </td>
                <td className="px-4 py-3.5">
                  <span
                    className={`inline-block text-xs font-medium px-2.5 py-0.5 rounded-full border ${STAGE_COLORS[app.stage]}`}
                  >
                    {STAGE_LABELS[app.stage]}
                  </span>
                </td>
                <td className="px-4 py-3.5 text-xs text-slate-600 hidden sm:table-cell">
                  {app.location ? (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      {app.location}
                    </span>
                  ) : (
                    '—'
                  )}
                </td>
                <td className="px-4 py-3.5 text-xs text-slate-600 hidden md:table-cell">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    {new Date(app.appliedAt).toLocaleDateString()}
                  </span>
                </td>
                <td className="px-4 py-3.5 text-xs text-slate-600 text-right">
                  <span className="inline-flex items-center gap-1">
                    <CheckSquare className="w-3.5 h-3.5 text-slate-400" />
                    {app._count?.tasks ?? 0}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
