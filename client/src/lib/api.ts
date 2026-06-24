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
    create: (data: Partial<import('../types').Project>) =>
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
    upload: (projectId: string, file: File, eventId?: string) => {
      const formData = new FormData();
      formData.append('file', file);
      const endpoint = eventId
        ? `/media/upload/${projectId}/${eventId}`
        : `/media/upload/${projectId}`;
      return request<import('../types').MediaFile>(endpoint, {
        method: 'POST',
        body: formData,
      });
    },
    uploadToCategory: (projectId: string, categoryId: string, file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      return request<import('../types').MediaFile>(
        `/media/upload/${projectId}/category/${categoryId}`,
        { method: 'POST', body: formData }
      );
    },
    delete: (mediaId: string) => request(`/media/${mediaId}`, { method: 'DELETE' }),
  },

  public: {
    getTimeline: (slug: string) =>
      request<import('../types').ProjectFull>(`/timeline/${slug}`),
    search: (slug: string, q: string, lang: string) =>
      request<import('../types').TimelineEvent[]>(
        `/timeline/${slug}/search?q=${encodeURIComponent(q)}&lang=${lang}`
      ),
    track: (slug: string, type: string, meta?: { event_id?: string; language?: string }) =>
      request(`/timeline/${slug}/track`, {
        method: 'POST',
        body: JSON.stringify({ type, ...meta }),
      }),
  },
};

export { ApiError };
