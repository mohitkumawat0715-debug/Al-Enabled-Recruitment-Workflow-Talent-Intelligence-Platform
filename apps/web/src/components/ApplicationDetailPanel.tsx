'use client';

import {
  applicationsApi,
  contactsApi,
  documentsApi,
  notesApi,
  tasksApi,
} from '@/lib/api';
import {
  STAGE_COLORS,
  STAGE_LABELS,
  STAGES,
  type AnalysisResponse,
  type ApplicationDetail,
  type Contact,
  type DocumentItem,
  type NoteItem,
  type Stage,
  type TaskPriority,
} from '@/types';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Circle,
  Download,
  ExternalLink,
  FileText,
  Linkedin,
  Mail,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  UserPlus,
} from 'lucide-react';
import { FormEvent, useCallback, useEffect, useState } from 'react';

type TabKey =
  | 'overview'
  | 'tasks'
  | 'notes'
  | 'documents'
  | 'contacts'
  | 'analysis';

interface ApplicationDetailPanelProps {
  applicationId: string;
  onUpdated?: () => void;
  onDeleted?: () => void;
}

export function ApplicationDetailPanel({
  applicationId,
  onUpdated,
  onDeleted,
}: ApplicationDetailPanelProps) {
  const [activeTab, setActiveTab] = useState<TabKey>('tasks');
  const [detail, setDetail] = useState<ApplicationDetail | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisResponse | null>(null);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloadNotice, setDownloadNotice] = useState('');

  // Tasks form state
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDueAt, setTaskDueAt] = useState('');
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('MEDIUM');

  // Notes form state (POST /applications/:id/notes)
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');

  // Documents form state (POST /applications/:id/documents)
  const [docTitle, setDocTitle] = useState('');
  const [docType, setDocType] = useState<'RESUME' | 'COVER_LETTER' | 'OTHER'>(
    'RESUME',
  );
  const [docUrl, setDocUrl] = useState('');
  const [docFile, setDocFile] = useState<File | null>(null);

  // Contacts form state (POST /contacts)
  const [contactName, setContactName] = useState('');
  const [contactRole, setContactRole] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactLinkedin, setContactLinkedin] = useState('');

  // Analysis form state (Step 6)
  const [resumeText, setResumeText] = useState('');
  const [analyzing, setAnalyzing] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [appData, analysisData, docsData, contactsData, notesData] =
        await Promise.all([
          applicationsApi.getById(applicationId),
          applicationsApi.getAnalysis(applicationId).catch(() => null),
          documentsApi.listByApplication(applicationId).catch(() => []),
          contactsApi.listByApplication(applicationId).catch(() => []),
          notesApi.listByApplication(applicationId).catch(() => []),
        ]);
      setDetail(appData);
      setAnalysis(analysisData);
      setDocuments(docsData);
      setContacts(contactsData);
      setNotes(notesData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load details');
    } finally {
      setLoading(false);
    }
  }, [applicationId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleStageChange(newStage: Stage) {
    if (!detail) return;
    try {
      await applicationsApi.updateStage(detail.id, { stage: newStage });
      await loadData();
      onUpdated?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update stage');
    }
  }

  async function handleDeleteApp() {
    if (!detail) return;
    if (!confirm(`Delete ${detail.role} at ${detail.company.name}?`)) return;
    await applicationsApi.remove(detail.id);
    onUpdated?.();
    onDeleted?.();
  }

  async function handleAddTask(e: FormEvent) {
    e.preventDefault();
    if (!detail || !taskTitle.trim()) return;
    setError('');
    try {
      await tasksApi.create(detail.id, {
        title: taskTitle.trim(),
        priority: taskPriority,
        dueAt: taskDueAt ? new Date(taskDueAt).toISOString() : undefined,
      });
      setTaskTitle('');
      setTaskDueAt('');
      setTaskPriority('MEDIUM');
      await loadData();
      onUpdated?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create task');
    }
  }

  async function handleToggleTask(taskId: string, isCompleted: boolean) {
    await tasksApi.update(taskId, { isCompleted: !isCompleted });
    await loadData();
    onUpdated?.();
  }

  async function handleDeleteTask(taskId: string) {
    await tasksApi.remove(taskId);
    await loadData();
    onUpdated?.();
  }

  async function handleAddNote(e: FormEvent) {
    e.preventDefault();
    if (!detail || !noteContent.trim()) return;
    setError('');
    try {
      await notesApi.create(detail.id, {
        title: noteTitle.trim() || 'Call / Interview Note',
        content: noteContent.trim(),
      });
      setNoteTitle('');
      setNoteContent('');
      await loadData();
      onUpdated?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save note');
    }
  }

  async function handleUploadDocument(e: FormEvent) {
    e.preventDefault();
    if (!detail || (!docTitle.trim() && !docFile)) return;
    setError('');
    try {
      await documentsApi.upload(detail.id, {
        title: docTitle.trim() || undefined,
        type: docType,
        fileUrl: docUrl.trim() || undefined,
        file: docFile,
      });
      setDocTitle('');
      setDocUrl('');
      setDocFile(null);
      await loadData();
      onUpdated?.();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to upload document',
      );
    }
  }

  async function handleDownloadDocument(docId: string) {
    setError('');
    setDownloadNotice('');
    try {
      const info = await documentsApi.getDownload(docId);
      setDownloadNotice(
        `Mock download URL for "${info.title}": ${info.downloadUrl}`,
      );
      if (/^https?:\/\//i.test(info.downloadUrl)) {
        window.open(info.downloadUrl, '_blank', 'noopener,noreferrer');
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to fetch download URL',
      );
    }
  }

  async function handleDeleteDocument(docId: string) {
    setError('');
    await documentsApi.remove(docId);
    await loadData();
    onUpdated?.();
  }

  async function handleAddContact(e: FormEvent) {
    e.preventDefault();
    if (!detail || !contactName.trim()) return;
    setError('');
    try {
      await contactsApi.create({
        name: contactName.trim(),
        role: contactRole.trim() || undefined,
        email: contactEmail.trim() || undefined,
        linkedinUrl: contactLinkedin.trim() || undefined,
        applicationId: detail.id,
      });
      setContactName('');
      setContactRole('');
      setContactEmail('');
      setContactLinkedin('');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add contact');
    }
  }

  async function handleDeleteContact(contactId: string) {
    setError('');
    await contactsApi.remove(contactId);
    await loadData();
  }

  async function handleRunAnalysis(e: FormEvent) {
    e.preventDefault();
    if (!detail) return;
    setAnalyzing(true);
    setError('');
    try {
      const res = await applicationsApi.analyze(detail.id, {
        jdText: detail.jdText || undefined,
        resumeText: resumeText.trim() || undefined,
      });
      setAnalysis(res);
      await loadData();
      onUpdated?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Analysis failed');
    } finally {
      setAnalyzing(false);
    }
  }

  if (loading) {
    return (
      <div className="p-6 text-sm text-slate-500">
        Loading application details...
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="p-6 text-sm text-rose-600">
        {error || 'Application not found.'}
      </div>
    );
  }

  const now = Date.now();
  const tabs: Array<{ key: TabKey; label: string; count?: number }> = [
    { key: 'overview', label: 'Overview' },
    { key: 'tasks', label: 'Tasks', count: detail.tasks.length },
    { key: 'notes', label: 'Notes', count: notes.length },
    { key: 'documents', label: 'Docs', count: documents.length },
    { key: 'contacts', label: 'Contacts', count: contacts.length },
    { key: 'analysis', label: 'Analysis' },
  ];

  const matchScore = analysis?.matchScore ?? detail.matchScore ?? null;
  const skills = analysis?.skills ?? detail.extractedSkills ?? [];
  const missingSkills = analysis?.missingSkills ?? detail.missingSkills ?? [];

  return (
    <div className="space-y-5">
      {error && (
        <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
          {error}
        </div>
      )}

      {/* Stage bar & quick metadata */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3.5">
        <div className="space-y-0.5">
          <p className="text-sm font-bold text-slate-900">{detail.role}</p>
          <p className="text-xs text-slate-500">
            {detail.company.name}
            {detail.location ? ` • ${detail.location}` : ''}
            {detail.salaryRange ? ` • ${detail.salaryRange}` : ''}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={detail.stage}
            onChange={(e) => handleStageChange(e.target.value as Stage)}
            className={`text-xs font-semibold px-3 py-1.5 rounded-lg border ${STAGE_COLORS[detail.stage]}`}
          >
            {STAGES.map((s) => (
              <option key={s} value={s}>
                {STAGE_LABELS[s]}
              </option>
            ))}
          </select>

          <button
            onClick={handleDeleteApp}
            title="Delete application"
            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-100 transition"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto border-b border-slate-200 pb-1">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition ${
              activeTab === tab.key
                ? 'bg-indigo-50 text-indigo-700'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {tab.label}
            {typeof tab.count === 'number' && (
              <span className="ml-1.5 text-[11px] opacity-75">
                ({tab.count})
              </span>
            )}
          </button>
        ))}
      </div>

      {/* TAB 1: OVERVIEW & STAGE HISTORY */}
      {activeTab === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 text-xs bg-white rounded-xl border border-slate-200 p-4">
            <div>
              <span className="text-slate-400 block">Company</span>
              <span className="font-medium text-slate-900">
                {detail.company.name}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block">Applied Date</span>
              <span className="font-medium text-slate-900">
                {new Date(detail.appliedAt).toLocaleDateString()}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block">Salary Range</span>
              <span className="font-medium text-slate-900">
                {detail.salaryRange || '—'}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block">Job Link</span>
              {detail.jobUrl ? (
                <a
                  href={detail.jobUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-indigo-600 font-medium hover:underline"
                >
                  Open Posting <ExternalLink className="w-3 h-3" />
                </a>
              ) : (
                <span className="text-slate-500">—</span>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900">Stage History</h3>
            <div className="space-y-2">
              {detail.stageHistory.map((h) => (
                <div
                  key={h.id}
                  className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs"
                >
                  <span>
                    {h.fromStage ? `${h.fromStage} → ` : ''}
                    <strong className="text-slate-900">{h.toStage}</strong>
                    {h.reason ? ` — ${h.reason}` : ''}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {new Date(h.changedAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: TASKS & ICS REMINDERS */}
      {activeTab === 'tasks' && (
        <div className="space-y-4">
          <form
            onSubmit={handleAddTask}
            className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2.5"
          >
            <input
              type="text"
              required
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="Add task (e.g. Complete OA, Prepare System Design)"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="datetime-local"
                value={taskDueAt}
                onChange={(e) => setTaskDueAt(e.target.value)}
                className="flex-1 min-w-[160px] rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
              />
              <select
                value={taskPriority}
                onChange={(e) =>
                  setTaskPriority(e.target.value as TaskPriority)
                }
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="HIGH">High Priority</option>
                <option value="MEDIUM">Medium Priority</option>
                <option value="LOW">Low Priority</option>
              </select>
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 text-white px-3 py-1.5 text-xs font-medium hover:bg-indigo-700"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Task
              </button>
            </div>
          </form>

          <div className="space-y-2">
            {detail.tasks.map((task) => {
              const isOverdue =
                !task.isCompleted &&
                !!task.dueAt &&
                new Date(task.dueAt).getTime() < now;

              return (
                <div
                  key={task.id}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs transition ${
                    isOverdue
                      ? 'bg-rose-50/70 border-rose-300'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  <button
                    onClick={() => handleToggleTask(task.id, task.isCompleted)}
                    className="flex items-start gap-2.5 text-left flex-1"
                  >
                    {task.isCompleted ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <Circle
                        className={`w-4 h-4 shrink-0 mt-0.5 ${
                          isOverdue ? 'text-rose-500' : 'text-slate-400'
                        }`}
                      />
                    )}
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`font-medium ${
                            task.isCompleted
                              ? 'line-through text-slate-400'
                              : isOverdue
                                ? 'text-rose-800'
                                : 'text-slate-900'
                          }`}
                        >
                          {task.title}
                        </span>
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                          {task.priority}
                        </span>
                        {isOverdue && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-rose-100 text-rose-700">
                            <AlertCircle className="w-3 h-3" />
                            Overdue
                          </span>
                        )}
                      </div>
                      {task.dueAt && (
                        <p
                          className={`text-[11px] mt-0.5 flex items-center gap-1 ${
                            isOverdue
                              ? 'text-rose-600 font-medium'
                              : 'text-slate-500'
                          }`}
                        >
                          <Calendar className="w-3 h-3" />
                          Due {new Date(task.dueAt).toLocaleString()}
                        </p>
                      )}
                    </div>
                  </button>

                  <div className="flex items-center gap-1.5">
                    {task.dueAt && (
                      <a
                        href={tasksApi.reminderIcsUrl(task.id)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-indigo-200 bg-indigo-50 text-[11px] font-medium text-indigo-700 hover:bg-indigo-100"
                        title="Download .ics calendar reminder"
                      >
                        <Download className="w-3 h-3" />
                        ICS
                      </a>
                    )}
                    <button
                      onClick={() => handleDeleteTask(task.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                      title="Delete task"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
            {detail.tasks.length === 0 && (
              <p className="text-xs text-slate-400 text-center py-6">
                No tasks yet. Add one with a due date to auto-schedule a BullMQ
                reminder!
              </p>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: NOTES (POST /applications/:id/notes) */}
      {activeTab === 'notes' && (
        <div className="space-y-4">
          <form
            onSubmit={handleAddNote}
            className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2"
          >
            <input
              type="text"
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder="Note title (e.g. Recruiter Screening Call)"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <textarea
              rows={3}
              required
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              placeholder="Write interview questions, feedback, or follow-up details..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                className="rounded-lg bg-slate-900 text-white px-3.5 py-1.5 text-xs font-medium hover:bg-slate-800"
              >
                Save Note
              </button>
            </div>
          </form>

          <div className="space-y-2.5">
            {notes.map((n) => (
              <div
                key={n.id}
                className="rounded-xl bg-white border border-slate-200 p-3.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="font-semibold text-slate-900">
                    {n.title || 'Note'}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {new Date(n.createdAt).toLocaleString()}
                  </span>
                </div>
                <p className="text-slate-700 whitespace-pre-wrap leading-relaxed">
                  {n.content}
                </p>
              </div>
            ))}
            {notes.length === 0 && (
              <p className="text-xs text-slate-400 text-center py-6">
                No notes yet.
              </p>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: DOCUMENTS (POST /applications/:id/documents) */}
      {activeTab === 'documents' && (
        <div className="space-y-4">
          {downloadNotice && (
            <div className="rounded-lg bg-indigo-50 border border-indigo-200 px-3 py-2 text-xs text-indigo-800 break-all">
              {downloadNotice}
            </div>
          )}

          <form
            onSubmit={handleUploadDocument}
            className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
                placeholder="Document name (e.g. Resume_v2.pdf)"
                className="sm:col-span-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <select
                value={docType}
                onChange={(e) =>
                  setDocType(
                    e.target.value as 'RESUME' | 'COVER_LETTER' | 'OTHER',
                  )
                }
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="RESUME">Resume</option>
                <option value="COVER_LETTER">Cover Letter</option>
                <option value="OTHER">Other</option>
              </select>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="file"
                onChange={(e) => setDocFile(e.target.files?.[0] ?? null)}
                className="flex-1 text-xs text-slate-600 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border file:border-slate-300 file:bg-white file:text-xs"
              />
              <input
                type="text"
                value={docUrl}
                onChange={(e) => setDocUrl(e.target.value)}
                placeholder="Or paste URL (optional)"
                className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1 rounded-lg bg-indigo-600 text-white px-3 py-1.5 text-xs font-medium hover:bg-indigo-700"
              >
                <Upload className="w-3.5 h-3.5" />
                Save
              </button>
            </div>
          </form>

          <div className="space-y-2">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <FileText className="w-4 h-4 text-indigo-600 shrink-0" />
                  <div>
                    <p className="font-medium text-slate-900">{doc.title}</p>
                    <p className="text-[11px] text-slate-500">
                      {doc.type} • {doc.version} •{' '}
                      {new Date(doc.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleDownloadDocument(doc.id)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 text-[11px] text-slate-700 hover:bg-slate-50"
                  >
                    <Download className="w-3 h-3" />
                    Download
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteDocument(doc.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
            {documents.length === 0 && (
              <p className="text-xs text-slate-400 text-center py-6">
                No documents attached yet.
              </p>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: CONTACTS (POST /contacts, GET /applications/:id/contacts) */}
      {activeTab === 'contacts' && (
        <div className="space-y-4">
          <form
            onSubmit={handleAddContact}
            className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                required
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="Contact name *"
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
              />
              <input
                type="text"
                value={contactRole}
                onChange={(e) => setContactRole(e.target.value)}
                placeholder="Role (e.g. Tech Recruiter)"
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
              />
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="Email"
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
              />
              <input
                type="url"
                value={contactLinkedin}
                onChange={(e) => setContactLinkedin(e.target.value)}
                placeholder="LinkedIn URL"
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 text-white px-3 py-1.5 text-xs font-medium hover:bg-indigo-700"
              >
                <UserPlus className="w-3.5 h-3.5" />
                Add Contact
              </button>
            </div>
          </form>

          <div className="space-y-2">
            {contacts.map((c) => (
              <div
                key={c.id}
                className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs flex items-center justify-between gap-2"
              >
                <div>
                  <p className="font-semibold text-slate-900">{c.name}</p>
                  {c.role && <p className="text-slate-500">{c.role}</p>}
                  <div className="flex flex-wrap gap-3 mt-1.5 text-[11px] text-indigo-600">
                    {c.email && (
                      <a
                        href={`mailto:${c.email}`}
                        className="inline-flex items-center gap-1 hover:underline"
                      >
                        <Mail className="w-3 h-3" />
                        {c.email}
                      </a>
                    )}
                    {c.linkedinUrl && (
                      <a
                        href={c.linkedinUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 hover:underline"
                      >
                        <Linkedin className="w-3 h-3" />
                        LinkedIn
                      </a>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteContact(c.id)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                  title="Delete contact"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            {contacts.length === 0 && (
              <p className="text-xs text-slate-400 text-center py-6">
                No contacts linked to this company yet.
              </p>
            )}
          </div>
        </div>
      )}

      {/* TAB 6: JD ANALYSIS & REMINDERS */}
      {activeTab === 'analysis' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                Resume Match Score
              </h3>
              <span className="text-sm font-bold text-indigo-700">
                {matchScore !== null ? `${matchScore}%` : 'Not analyzed'}
              </span>
            </div>

            {matchScore !== null && (
              <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-indigo-600 transition-all"
                  style={{ width: `${Math.min(100, Math.max(0, matchScore))}%` }}
                />
              </div>
            )}

            {skills.length > 0 && (
              <div className="text-xs space-y-1">
                <p className="font-medium text-slate-600">
                  Extracted JD Skills
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {skills.map((s) => (
                    <span
                      key={s}
                      className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {missingSkills.length > 0 && (
              <div className="text-xs space-y-1">
                <p className="font-medium text-slate-600">
                  Missing Skills (Tailor Resume)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {missingSkills.map((s) => (
                    <span
                      key={s}
                      className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <form
            onSubmit={handleRunAnalysis}
            className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2"
          >
            <label className="block text-xs font-medium text-slate-700">
              Paste Resume Text to Run / Refresh Analysis
            </label>
            <textarea
              rows={3}
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              placeholder="Paste your resume skills/experience snippet..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="submit"
              disabled={analyzing}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 text-white px-3.5 py-1.5 text-xs font-medium hover:bg-indigo-700 disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {analyzing ? 'Analyzing via FastAPI...' : 'Run Skill Match'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
