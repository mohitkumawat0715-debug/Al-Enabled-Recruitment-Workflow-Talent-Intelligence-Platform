'use client';

import { applicationsApi } from '@/lib/api';
import { STAGE_LABELS, STAGES, type Stage } from '@/types';
import { Sparkles, X } from 'lucide-react';
import { FormEvent, useState } from 'react';

interface AddApplicationModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}

export function AddApplicationModal({
  open,
  onClose,
  onCreated,
}: AddApplicationModalProps) {
  const [companyName, setCompanyName] = useState('');
  const [role, setRole] = useState('');
  const [jobUrl, setJobUrl] = useState('');
  const [location, setLocation] = useState('');
  const [salaryRange, setSalaryRange] = useState('');
  const [stage, setStage] = useState<Stage>('APPLIED');
  const [jdText, setJdText] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [prefilling, setPrefilling] = useState(false);

  if (!open) return null;

  async function handleQuickFill() {
    if (!jobUrl.trim() && !jdText.trim()) {
      setError('Paste a Job URL or JD text first to auto-fill.');
      return;
    }
    setError('');
    setPrefilling(true);
    try {
      const res = await applicationsApi.quickAdd({
        jobUrl: jobUrl.trim() || undefined,
        jdText: jdText.trim() || undefined,
      });
      if (res.company) setCompanyName(res.company);
      if (res.role) setRole(res.role);
      if (res.location) setLocation(res.location);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Quick-add failed');
    } finally {
      setPrefilling(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await applicationsApi.create({
        companyName,
        role,
        jobUrl: jobUrl.trim() || undefined,
        location: location.trim() || undefined,
        salaryRange: salaryRange.trim() || undefined,
        stage,
        jdText: jdText.trim() || undefined,
      });
      setCompanyName('');
      setRole('');
      setJobUrl('');
      setLocation('');
      setSalaryRange('');
      setStage('APPLIED');
      setJdText('');
      onCreated();
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to create application',
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl border border-slate-200 shadow-lg w-full max-w-lg max-h-[90vh] overflow-y-auto p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Add Application</h2>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mt-3 rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Job URL (optional — paste &amp; click Auto-Fill)
            </label>
            <div className="flex gap-2">
              <input
                type="url"
                value={jobUrl}
                onChange={(e) => setJobUrl(e.target.value)}
                placeholder="https://boards.greenhouse.io/stripe/jobs/..."
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="button"
                onClick={handleQuickFill}
                disabled={prefilling}
                className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-medium text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {prefilling ? 'Filling...' : 'Auto-Fill'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Company *
              </label>
              <input
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Stripe"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Role *
              </label>
              <input
                type="text"
                required
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="Full Stack Engineer"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Location
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Bengaluru / Remote"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Salary Range
              </label>
              <input
                type="text"
                value={salaryRange}
                onChange={(e) => setSalaryRange(e.target.value)}
                placeholder="30-40 LPA"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Stage
              </label>
              <select
                value={stage}
                onChange={(e) => setStage(e.target.value as Stage)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {STAGES.map((s) => (
                  <option key={s} value={s}>
                    {STAGE_LABELS[s]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Job Description (optional)
            </label>
            <textarea
              rows={3}
              value={jdText}
              onChange={(e) => setJdText(e.target.value)}
              placeholder="Paste JD text here (also works with Auto-Fill & Skill Match)"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-indigo-600 text-white px-4 py-2 text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Create Application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
