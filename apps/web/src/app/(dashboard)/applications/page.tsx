'use client';

import { AddApplicationModal } from '@/components/AddApplicationModal';
import { ApplicationDrawer } from '@/components/ApplicationDrawer';
import { ApplicationsList } from '@/components/ApplicationsList';
import { KanbanBoard } from '@/components/KanbanBoard';
import { applicationsApi } from '@/lib/api';
import {
  STAGE_LABELS,
  STAGES,
  type ApplicationSummary,
  type Stage,
} from '@/types';
import {
  Download,
  Kanban,
  List,
  Plus,
  Search,
} from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';

function ApplicationsWorkspace() {
  const searchParams = useSearchParams();

  const [applications, setApplications] = useState<ApplicationSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [view, setView] = useState<'board' | 'list'>('board');
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<string>('');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');

  const [selectedId, setSelectedId] = useState<string | null>(
    searchParams.get('id'),
  );
  const [addOpen, setAddOpen] = useState(false);

  const fetchApplications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await applicationsApi.list({
        search: search.trim() || undefined,
        stage: stageFilter || undefined,
      });
      setApplications(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load applications',
      );
    } finally {
      setLoading(false);
    }
  }, [search, stageFilter]);

  useEffect(() => {
    const timer = setTimeout(fetchApplications, 200);
    return () => clearTimeout(timer);
  }, [fetchApplications]);

  const sortedApplications = useMemo(() => {
    return [...applications].sort((a, b) => {
      const diff =
        new Date(a.appliedAt).getTime() - new Date(b.appliedAt).getTime();
      return sortOrder === 'newest' ? -diff : diff;
    });
  }, [applications, sortOrder]);

  async function handleMoveStage(applicationId: string, newStage: Stage) {
    const previous = applications;
    setApplications((prev) =>
      prev.map((app) =>
        app.id === applicationId ? { ...app, stage: newStage } : app,
      ),
    );

    try {
      await applicationsApi.updateStage(applicationId, { stage: newStage });
    } catch (err) {
      setApplications(previous);
      setError(
        err instanceof Error ? err.message : 'Failed to update stage',
      );
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Applications</h1>
          <p className="text-sm text-slate-500">
            Drag cards across stages or switch to list view to filter &amp; sort
          </p>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={applicationsApi.exportCsvUrl()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </a>
          <button
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 text-white px-4 py-2 text-sm font-medium hover:bg-indigo-700 transition"
          >
            <Plus className="w-4 h-4" />
            Add Application
          </button>
        </div>
      </div>

      {/* Controls: Search, Stage Filter, Sort, Board/List Toggle */}
      <div className="bg-white rounded-xl border border-slate-200 p-3 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search company, role, location..."
              className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">All Stages</option>
            {STAGES.map((s) => (
              <option key={s} value={s}>
                {STAGE_LABELS[s]}
              </option>
            ))}
          </select>

          <select
            value={sortOrder}
            onChange={(e) =>
              setSortOrder(e.target.value as 'newest' | 'oldest')
            }
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
        </div>

        {/* Board / List toggle */}
        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 self-start md:self-auto">
          <button
            onClick={() => setView('board')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition ${
              view === 'board'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Kanban className="w-3.5 h-3.5" />
            Board
          </button>
          <button
            onClick={() => setView('list')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition ${
              view === 'list'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            List
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-2.5 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Main View */}
      {loading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-sm text-slate-500">
          Loading pipeline...
        </div>
      ) : view === 'board' ? (
        <KanbanBoard
          applications={sortedApplications}
          onSelect={setSelectedId}
          onMoveStage={handleMoveStage}
        />
      ) : (
        <ApplicationsList
          applications={sortedApplications}
          onSelect={setSelectedId}
        />
      )}

      {/* Modals & Drawer */}
      <AddApplicationModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onCreated={fetchApplications}
      />

      <ApplicationDrawer
        applicationId={selectedId}
        onClose={() => setSelectedId(null)}
        onUpdated={fetchApplications}
      />
    </div>
  );
}

export default function ApplicationsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-10 text-center text-sm text-slate-500">
          Loading applications...
        </div>
      }
    >
      <ApplicationsWorkspace />
    </Suspense>
  );
}
