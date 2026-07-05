import { uploadFormData } from './upload';

const API_BASE = '/api';

class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = localStorage.getItem('token');
  const headers: Record<string, string> = {
  };

  if (options.body && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers: { ...headers, ...(options.headers as Record<string, string>) },
      credentials: 'include',
    });
  } catch {
    throw new ApiError(
      0,
      'Cannot reach the API server. Run "npm run dev" from the project root to start both frontend and backend.'
    );
  }

  if (!res.ok) {
    const data = await res.json().catch(() => ({ error: 'Request failed' }));
    const detail = data.details
      ? ` ${JSON.stringify(data.details)}`
      : '';
    throw new ApiError(res.status, (data.error || 'Request failed') + detail);
  }

  if (res.status === 204) return {} as T;
  return res.json();
}

export const api = {
  auth: {
    login: (email: string, password: string) =>
      request<{ token: string; admin: { id: string; email: string } }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }),
    logout: () => request('/auth/logout', { method: 'POST' }),
    me: () => request<{ id: string; email: string }>('/auth/me'),
  },

  projects: {
    list: (search?: string) =>
      request<import('../types').Project[]>(`/projects${search ? `?search=${encodeURIComponent(search)}` : ''}`),
    get: (id: string) => request<import('../types').ProjectFull>(`/projects/${id}`),
    previewBySlug: (slug: string) =>
      request<import('../types').ProjectFull>(`/projects/preview/slug/${slug}`),
    create: (data: Partial<import('../types').Project> & { template_id?: import('../types').ProjectTemplateId }) =>
      request<import('../types').Project>('/projects', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: Partial<import('../types').Project>) =>
      request<import('../types').Project>(`/projects/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    delete: (id: string) => request(`/projects/${id}`, { method: 'DELETE' }),
    duplicate: (id: string) =>
      request<import('../types').Project>(`/projects/${id}/duplicate`, { method: 'POST' }),
    publish: (id: string) =>
      request<import('../types').Project>(`/projects/${id}/publish`, { method: 'POST' }),
    unpublish: (id: string) =>
      request<import('../types').Project>(`/projects/${id}/unpublish`, { method: 'POST' }),
    updateSettings: (id: string, data: Partial<import('../types').ProjectSettings>) =>
      request(`/projects/${id}/settings`, { method: 'PUT', body: JSON.stringify(data) }),
    updateTheme: (id: string, data: Partial<import('../types').Theme>) =>
      request(`/projects/${id}/theme`, { method: 'PUT', body: JSON.stringify(data) }),
    getAnalytics: (id: string) =>
      request<import('../types').ProjectAnalytics>(`/projects/${id}/analytics`),
    export: (id: string) =>
      request<{ version: number; exported_at: string; project: import('../types').ProjectFull }>(
        `/projects/${id}/export`
      ),
    import: (bundle: { version?: number; project?: import('../types').ProjectFull }) =>
      request<import('../types').ProjectFull>('/projects/import', {
        method: 'POST',
        body: JSON.stringify(bundle),
      }),
    listTemplates: () =>
      request<import('../types').ProjectTemplateSummary[]>('/projects/templates/list'),
    getFeedback: (id: string) =>
      request<import('../types').ClientFeedback[]>(`/projects/${id}/feedback`),
    deleteFeedback: (projectId: string, feedbackId: string) =>
      request(`/projects/${projectId}/feedback/${feedbackId}`, { method: 'DELETE' }),
    regeneratePreviewToken: (id: string) =>
      request<{ preview_token: string }>(`/projects/${id}/regenerate-preview-token`, { method: 'POST' }),
    getVisitorPhotos: (id: string) =>
      request<import('../types').VisitorPhoto[]>(`/projects/${id}/visitor-photos`),
    updateVisitorPhoto: (projectId: string, photoId: string, status: 'approved' | 'rejected') =>
      request(`/projects/${projectId}/visitor-photos/${photoId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
  },

  events: {
    create: (projectId: string, data: Partial<import('../types').TimelineEvent> & { tag_ids?: string[] }) =>
      request<import('../types').TimelineEvent>(`/projects/${projectId}/events`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    update: (projectId: string, eventId: string, data: Partial<import('../types').TimelineEvent> & { tag_ids?: string[] }) =>
      request<import('../types').TimelineEvent>(`/projects/${projectId}/events/${eventId}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    delete: (projectId: string, eventId: string) =>
      request(`/projects/${projectId}/events/${eventId}`, { method: 'DELETE' }),
    duplicate: (projectId: string, eventId: string) =>
      request<import('../types').TimelineEvent>(`/projects/${projectId}/events/${eventId}/duplicate`, {
        method: 'POST',
      }),
    reorder: (projectId: string, items: { id: string; sort_order: number }[]) =>
      request(`/projects/${projectId}/events/reorder`, {
        method: 'PUT',
        body: JSON.stringify({ items }),
      }),
  },

  categories: {
    create: (projectId: string, data: Partial<import('../types').Category>) =>
      request<import('../types').Category>(`/projects/${projectId}/categories`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    update: (projectId: string, categoryId: string, data: Partial<import('../types').Category>) =>
      request<import('../types').Category>(`/projects/${projectId}/categories/${categoryId}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    delete: (projectId: string, categoryId: string) =>
      request(`/projects/${projectId}/categories/${categoryId}`, { method: 'DELETE' }),
  },

  tags: {
    create: (projectId: string, data: Partial<import('../types').Tag>) =>
      request<import('../types').Tag>(`/projects/${projectId}/tags`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    delete: (projectId: string, tagId: string) =>
      request(`/projects/${projectId}/tags/${tagId}`, { method: 'DELETE' }),
  },

  media: {
    upload: (
      projectId: string,
      file: File,
      eventId?: string,
      onProgress?: (percent: number) => void
    ) => {
      const formData = new FormData();
      formData.append('file', file);
      const endpoint = eventId
        ? `/media/upload/${projectId}/${eventId}`
        : `/media/upload/${projectId}`;
      if (onProgress) {
        return uploadFormData<import('../types').MediaFile>(endpoint, formData, onProgress);
      }
      return request<import('../types').MediaFile>(endpoint, {
        method: 'POST',
        body: formData,
      });
    },
    uploadToCategory: (
      projectId: string,
      categoryId: string,
      file: File,
      onProgress?: (percent: number) => void
    ) => {
      const formData = new FormData();
      formData.append('file', file);
      const endpoint = `/media/upload/${projectId}/category/${categoryId}`;
      if (onProgress) {
        return uploadFormData<import('../types').MediaFile>(endpoint, formData, onProgress);
      }
      return request<import('../types').MediaFile>(endpoint, {
        method: 'POST',
        body: formData,
      });
    },
    delete: (mediaId: string) => request(`/media/${mediaId}`, { method: 'DELETE' }),
    update: (mediaId: string, data: { client_downloadable?: boolean }) =>
      request<import('../types').MediaFile>(`/media/${mediaId}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
  },

  public: {
    getTimeline: (slug: string) =>
      request<import('../types').ProjectFull>(`/timeline/${slug}`),
    previewTimeline: (slug: string, token: string) =>
      request<import('../types').ProjectFull>(
        `/timeline/${slug}/preview?token=${encodeURIComponent(token)}`
      ),
    search: (slug: string, q: string, lang: string) =>
      request<{ events: import('../types').TimelineEvent[]; departments: import('../types').Category[] }>(
        `/timeline/${slug}/search?q=${encodeURIComponent(q)}&lang=${lang}`
      ),
    track: (slug: string, type: string, meta?: { event_id?: string; language?: string }) =>
      request(`/timeline/${slug}/track`, {
        method: 'POST',
        body: JSON.stringify({ type, ...meta }),
      }),
    getVisitorCount: (slug: string) =>
      request<{ count: number }>(`/timeline/${slug}/visitors`),
    getFeedbackQuotes: (slug: string) =>
      request<{ id: string; reviewer_name: string; comment: string }[]>(
        `/timeline/${slug}/feedback-quotes`
      ),
    getVisitorPhotos: (slug: string) =>
      request<import('../types').VisitorPhoto[]>(`/timeline/${slug}/photos`),
    uploadVisitorPhoto: async (slug: string, file: File, caption?: string) => {
      const form = new FormData();
      form.append('photo', file);
      if (caption) form.append('caption', caption);
      const res = await fetch(`/api/timeline/${slug}/photos`, { method: 'POST', body: form });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Upload failed');
      }
      return res.json() as Promise<import('../types').VisitorPhoto>;
    },
    submitFeedback: (
      slug: string,
      token: string,
      data: {
        reviewer_name: string;
        comment: string;
        status: import('../types').FeedbackStatus;
        event_id?: string | null;
        media_id?: string | null;
        media_label?: string | null;
      }
    ) =>
      request<import('../types').ClientFeedback>(
        `/timeline/${slug}/feedback?token=${encodeURIComponent(token)}`,
        { method: 'POST', body: JSON.stringify(data) }
      ),
    submitFavoritesRecap: (slug: string, email: string, eventIds: string[]) =>
      request<{ recap_token: string; recap_url: string }>(`/timeline/${slug}/favorites-recap`, {
        method: 'POST',
        body: JSON.stringify({ email, event_ids: eventIds }),
      }),
    getFavoritesRecap: (slug: string, token: string) =>
      request<{ event_ids: string[]; email: string }>(`/timeline/${slug}/favorites-recap/${token}`),
  },
};

export { ApiError };
