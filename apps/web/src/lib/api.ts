import type {
  AnalysisResponse,
  AnalyticsRange,
  AnalyticsSummary,
  ApplicationDetail,
  ApplicationSummary,
  Contact,
  DocumentItem,
  NoteItem,
  QuickAddResponse,
  Stage,
  TaskItem,
  TaskPriority,
  User,
} from '@/types';

export const API_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    credentials: 'include', // Sends HTTP-only access_token & refresh_token cookies
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const errData = await res.json();
      if (Array.isArray(errData.message)) {
        message = errData.message.join(', ');
      } else if (errData.message) {
        message = errData.message;
      }
    } catch {
      // ignore non-JSON error body
    }
    throw new Error(message);
  }

  return res.json();
}

export const authApi = {
  register(data: { name: string; email: string; password: string }) {
    return request<{ user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  login(data: { email: string; password: string }) {
    return request<{ user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  logout() {
    return request<{ message: string }>('/auth/logout', { method: 'POST' });
  },
  me() {
    return request<{ user: User }>('/auth/me');
  },
};

export const applicationsApi = {
  list(params?: { stage?: string; company?: string; search?: string }) {
    const query = new URLSearchParams();
    if (params?.stage) query.set('stage', params.stage);
    if (params?.company) query.set('company', params.company);
    if (params?.search) query.set('search', params.search);
    const qs = query.toString();
    return request<ApplicationSummary[]>(
      `/applications${qs ? `?${qs}` : ''}`,
    );
  },
  getById(id: string) {
    return request<ApplicationDetail>(`/applications/${id}`);
  },
  create(data: {
    companyName: string;
    role: string;
    jobUrl?: string;
    location?: string;
    salaryRange?: string;
    stage?: Stage;
    jdText?: string;
  }) {
    return request<ApplicationSummary>('/applications', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  update(
    id: string,
    data: {
      companyName?: string;
      role?: string;
      jobUrl?: string;
      location?: string;
      salaryRange?: string;
      jdText?: string;
      note?: string;
      noteTitle?: string;
    },
  ) {
    return request<{ application: ApplicationSummary }>(`/applications/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },
  updateStage(id: string, data: { stage: Stage; note?: string }) {
    return request<{ application: ApplicationSummary }>(
      `/applications/${id}/stage`,
      {
        method: 'PATCH',
        body: JSON.stringify(data),
      },
    );
  },
  remove(id: string) {
    return request<{ message: string }>(`/applications/${id}`, {
      method: 'DELETE',
    });
  },
  quickAdd(data: { jobUrl?: string; jdText?: string }) {
    return request<QuickAddResponse>('/applications/quick-add', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  analyze(id: string, data: { jdText?: string; resumeText?: string }) {
    return request<AnalysisResponse>(`/applications/${id}/analyze`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  getAnalysis(id: string) {
    return request<AnalysisResponse>(`/applications/${id}/analysis`);
  },
  exportCsvUrl() {
    return `${API_URL}/applications/export?format=csv`;
  },
};

export const tasksApi = {
  create(
    applicationId: string,
    data: {
      title: string;
      description?: string;
      priority?: TaskPriority;
      dueAt?: string;
    },
  ) {
    return request<{ task: TaskItem }>(`/applications/${applicationId}/tasks`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  update(
    taskId: string,
    data: {
      title?: string;
      priority?: TaskPriority;
      dueAt?: string;
      isCompleted?: boolean;
    },
  ) {
    return request<TaskItem>(`/tasks/${taskId}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },
  remove(taskId: string) {
    return request<{ message: string }>(`/tasks/${taskId}`, {
      method: 'DELETE',
    });
  },
  reminderIcsUrl(taskId: string) {
    return `${API_URL}/tasks/${taskId}/reminder.ics`;
  },
};

export const documentsApi = {
  listByApplication(applicationId: string) {
    return request<DocumentItem[]>(
      `/applications/${applicationId}/documents`,
    );
  },
  async upload(
    applicationId: string,
    data: {
      title?: string;
      type?: 'RESUME' | 'COVER_LETTER' | 'OTHER';
      version?: string;
      fileUrl?: string;
      file?: File | null;
    },
  ): Promise<DocumentItem> {
    if (data.file) {
      const formData = new FormData();
      formData.append('file', data.file);
      if (data.title) formData.append('title', data.title);
      if (data.type) formData.append('type', data.type);
      if (data.version) formData.append('version', data.version);
      if (data.fileUrl) formData.append('fileUrl', data.fileUrl);

      const res = await fetch(
        `${API_URL}/applications/${applicationId}/documents`,
        {
          method: 'POST',
          credentials: 'include',
          body: formData,
        },
      );
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || `Upload failed (${res.status})`);
      }
      return res.json();
    }

    return request<DocumentItem>(`/applications/${applicationId}/documents`, {
      method: 'POST',
      body: JSON.stringify({
        title: data.title,
        type: data.type,
        version: data.version,
        fileUrl: data.fileUrl,
      }),
    });
  },
  getDownload(documentId: string) {
    return request<{
      id: string;
      title: string;
      downloadUrl: string;
      message: string;
    }>(`/documents/${documentId}/download`);
  },
  remove(documentId: string) {
    return request<{ message: string }>(`/documents/${documentId}`, {
      method: 'DELETE',
    });
  },
};

export const contactsApi = {
  listAll() {
    return request<Contact[]>('/contacts');
  },
  listByApplication(applicationId: string) {
    return request<Contact[]>(`/applications/${applicationId}/contacts`);
  },
  create(data: {
    name: string;
    role?: string;
    email?: string;
    phone?: string;
    linkedinUrl?: string;
    applicationId?: string;
    companyName?: string;
  }) {
    return request<Contact>('/contacts', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  remove(contactId: string) {
    return request<{ message: string }>(`/contacts/${contactId}`, {
      method: 'DELETE',
    });
  },
};

export const notesApi = {
  listByApplication(applicationId: string) {
    return request<NoteItem[]>(`/applications/${applicationId}/notes`);
  },
  create(applicationId: string, data: { title?: string; content: string }) {
    return request<NoteItem>(`/applications/${applicationId}/notes`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
};

export const analyticsApi = {
  summary(range: AnalyticsRange = 'all') {
    return request<AnalyticsSummary>(`/analytics/summary?range=${range}`);
  },
};
