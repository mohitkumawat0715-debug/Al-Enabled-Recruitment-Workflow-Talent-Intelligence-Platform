'use client';

import { analyticsApi } from '@/lib/api';
import {
  STAGE_COLORS,
  STAGE_LABELS,
  type AnalyticsRange,
  type AnalyticsSummary,
  type Stage,
} from '@/types';
import {
  Activity,
  ArrowRight,
  Award,
  Briefcase,
  Clock,
  TrendingUp,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const RANGE_OPTIONS: Array<{ value: AnalyticsRange; label: string }> = [
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: 'all', label: 'All time' },
];

const FUNNEL_BAR_COLORS: Record<Stage, string> = {
  APPLIED: 'bg-blue-500',
  OA: 'bg-amber-500',
  INTERVIEW: 'bg-purple-500',
  OFFER: 'bg-emerald-500',
  REJECTED: 'bg-rose-500',
};

export default function DashboardPage() {
  const [range, setRange] = useState<AnalyticsRange>('all');
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    analyticsApi
      .summary(range)
      .then(setSummary)
      .catch((err) =>
        setError(
          err instanceof Error ? err.message : 'Failed to load analytics',
        ),
      )
      .finally(() => setLoading(false));
  }, [range]);

  const total = summary?.totalApplications ?? 0;

  return (
    <div className="space-y-6">
      {/* Header + Date Range Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Analytics Dashboard
          </h1>
          <p className="text-sm text-slate-500">
            Track funnel conversions, response rate, and weekly velocity
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setRange(opt.value)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${
                  range === opt.value
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <Link
            href="/applications"
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 text-white px-3.5 py-2 text-xs font-medium hover:bg-slate-800 transition"
          >
            Pipeline Board
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-2.5 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Total Applications</span>
            <Briefcase className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-3xl font-bold text-slate-900 mt-2">
            {loading ? '—' : total}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            Rejected: {summary?.byStage.REJECTED ?? 0}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Response Rate</span>
            <TrendingUp className="w-4 h-4 text-purple-600" />
          </div>
          <p className="text-3xl font-bold text-slate-900 mt-2">
            {loading ? '—' : `${summary?.responseRate ?? 0}%`}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            (Interview + Offer) / Total
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Offer Rate</span>
            <Award className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-3xl font-bold text-slate-900 mt-2">
            {loading ? '—' : `${summary?.offerRate ?? 0}%`}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            Offers: {summary?.byStage.OFFER ?? 0}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Avg Time to Response</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-3xl font-bold text-slate-900 mt-2">
            {loading ? '—' : `${summary?.avgTimeToResponseDays ?? 0}d`}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            Applied → First stage change
          </p>
        </div>
      </div>

      {/* Charts Grid: Funnel + Weekly Velocity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Horizontal Funnel Bars (Tailwind) */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div>
            <h2 className="font-semibold text-slate-900">
              Stage Conversion Funnel
            </h2>
            <p className="text-xs text-slate-500">
              APPLIED → OA → INTERVIEW → OFFER progression
            </p>
          </div>

          {loading ? (
            <p className="text-sm text-slate-400 py-8 text-center">
              Loading funnel...
            </p>
          ) : (
            <div className="space-y-3.5 pt-1">
              {(summary?.funnel ?? []).map((step) => {
                const pct =
                  total > 0 ? Math.round((step.count / total) * 100) : 0;
                return (
                  <div key={step.stage} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">
                        {STAGE_LABELS[step.stage]}
                      </span>
                      <span className="text-slate-600 font-semibold">
                        {step.count}{' '}
                        <span className="text-slate-400 font-normal">
                          ({pct}%)
                        </span>
                      </span>
                    </div>
                    <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${FUNNEL_BAR_COLORS[step.stage]}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Applications per Week Line Chart (Recharts) */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div>
            <h2 className="font-semibold text-slate-900">
              Applications per Week
            </h2>
            <p className="text-xs text-slate-500">
              Weekly application velocity over time
            </p>
          </div>

          {loading ? (
            <p className="text-sm text-slate-400 py-8 text-center">
              Loading chart...
            </p>
          ) : (summary?.applicationsPerWeek.length ?? 0) === 0 ? (
            <p className="text-sm text-slate-400 py-12 text-center">
              No application data in this date range yet.
            </p>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={summary?.applicationsPerWeek}
                  margin={{ top: 8, right: 16, left: -16, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="week"
                    tick={{ fontSize: 11, fill: '#64748b' }}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                  />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="count"
                    name="Applications"
                    stroke="#4f46e5"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#4f46e5' }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Recent Activity List */}
      <div className="bg-white rounded-xl border border-slate-200">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-semibold text-slate-900 flex items-center gap-2">
            <Activity className="w-4 h-4 text-indigo-600" />
            Recent Activity
          </h2>
          <Link
            href="/applications"
            className="text-xs font-medium text-indigo-600 hover:underline"
          >
            View all applications
          </Link>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Loading recent activity...
          </div>
        ) : (summary?.recentActivity.length ?? 0) === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No stage updates yet. Move an application across stages to see
            activity here.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {summary?.recentActivity.map((item) => (
              <Link
                key={item.id}
                href={`/applications/${item.applicationId}`}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-5 py-3.5 hover:bg-slate-50 transition"
              >
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    {item.role}{' '}
                    <span className="text-slate-400 font-normal">at</span>{' '}
                    {item.company}
                  </p>
                  <p className="text-xs text-slate-500">
                    {item.fromStage ? `${item.fromStage} → ` : 'Created as '}
                    <strong className="text-slate-700">{item.toStage}</strong>
                    {item.reason ? ` • ${item.reason}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2.5">
                  <span
                    className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${STAGE_COLORS[item.toStage]}`}
                  >
                    {STAGE_LABELS[item.toStage]}
                  </span>
                  <span className="text-xs text-slate-400">
                    {new Date(item.changedAt).toLocaleDateString()}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
