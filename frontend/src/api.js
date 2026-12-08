const BASE_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

function getToken() {
  return localStorage.getItem('token');
}

async function request(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });

  if (res.status === 401) {
    localStorage.removeItem('token');
    window.dispatchEvent(new Event('auth:logout'));
  }

  const text = await res.text();
  let data = null;
  if (text) {
    try { data = JSON.parse(text); } catch { data = text; }
  }

  if (!res.ok) {
    let msg = `Ошибка ${res.status}`;
    if (data) {
      if (Array.isArray(data.detail)) {
        msg = data.detail.map((e) => e.msg || JSON.stringify(e)).join('; ');
      } else if (typeof data.detail === 'string') {
        msg = data.detail;
      } else if (typeof data === 'string') {
        msg = data;
      }
    }
    throw new Error(msg);
  }
  return data;
}

const qs = (params = {}) => {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== '' && v !== null && v !== undefined) q.append(k, v);
  });
  const s = q.toString();
  return s ? `?${s}` : '';
};

export const api = {
  register: (d) => request('/auth/register', { method: 'POST', body: JSON.stringify(d) }),
  login: (d) => request('/auth/login', { method: 'POST', body: JSON.stringify(d) }),

  me: () => request('/users/me'),
  updateMe: (d) => request('/users/me', { method: 'PUT', body: JSON.stringify(d) }),
  getUser: (id) => request(`/users/${id}`),

  listProjects: (params) => request(`/projects${qs(params)}`),
  myProjects: () => request('/projects/my'),
  getProject: (id) => request(`/projects/${id}`),
  createProject: (d) => request('/projects', { method: 'POST', body: JSON.stringify(d) }),
  updateProject: (id, d) => request(`/projects/${id}`, { method: 'PUT', body: JSON.stringify(d) }),
  deleteProject: (id) => request(`/projects/${id}`, { method: 'DELETE' }),

  apply: (projectId, d) => request(`/projects/${projectId}/applications`, { method: 'POST', body: JSON.stringify(d) }),
  projectApplications: (projectId) => request(`/projects/${projectId}/applications`),
  myApplications: () => request('/applications/my'),
  updateApplication: (id, d) => request(`/applications/${id}`, { method: 'PUT', body: JSON.stringify(d) }),

  invite: (projectId, d) => request(`/projects/${projectId}/invitations`, { method: 'POST', body: JSON.stringify(d) }),
  myInvitations: () => request('/invitations/my'),
  updateInvitation: (id, d) => request(`/invitations/${id}`, { method: 'PUT', body: JSON.stringify(d) }),

  getMessages: (projectId, params) => request(`/projects/${projectId}/messages${qs(params || {})}`),
  sendMessage: (projectId, d) => request(`/projects/${projectId}/messages`, { method: 'POST', body: JSON.stringify(d) }),

  dashboard: () => request('/dashboard'),
  seed: () => request('/seed', { method: 'POST' }),
};
