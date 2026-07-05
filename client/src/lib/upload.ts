import { ApiError } from './api';

const API_BASE = '/api';

export function uploadFormData<T>(
  endpoint: string,
  formData: FormData,
  onProgress?: (percent: number) => void
): Promise<T> {
  return new Promise((resolve, reject) => {
    const token = localStorage.getItem('token');
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_BASE}${endpoint}`);
    xhr.withCredentials = true;
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.min(100, Math.round((e.loaded / e.total) * 100)));
      }
    };

    xhr.onload = () => {
      let data: { error?: string; details?: unknown } = {};
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        /* non-json */
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(data as T);
        return;
      }
      const detail = data.details ? ` ${JSON.stringify(data.details)}` : '';
      reject(new ApiError(xhr.status, (data.error || 'Upload failed') + detail));
    };

    xhr.onerror = () => {
      reject(
        new ApiError(
          0,
          'Cannot reach the API server. Run "npm run dev" from the project root to start both frontend and backend.'
        )
      );
    };

    xhr.send(formData);
  });
}
