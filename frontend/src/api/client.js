// ─── PeopleStack API Client ───────────────────────────────────────────────────
const BASE = '/api/v1';

function getToken() {
  return localStorage.getItem('peoplestack_token');
}

async function request(path, options = {}) {
  const token = getToken();
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || 'Request failed');
  }
  if (res.status === 204) return null;
  return res.json();
}

// ── Auth ──────────────────────────────────────────────────────────────────────
export const authApi = {
  login: async (email, password) => {
    const form = new URLSearchParams({ username: email, password });
    const res = await fetch(`${BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form,
    });
    if (!res.ok) throw new Error('Invalid credentials');
    const data = await res.json();
    localStorage.setItem('peoplestack_token', data.access_token);
    localStorage.setItem('peoplestack_user', JSON.stringify(data.employee));
    return data;
  },
  me: () => request('/auth/me'),
  logout: async () => {
    try {
      await request('/auth/logout', { method: 'POST' });
    } catch {}
    localStorage.removeItem('peoplestack_token');
    localStorage.removeItem('peoplestack_user');
  },
};

// ── Employees ─────────────────────────────────────────────────────────────────
export const employeeApi = {
  list:   (params = {}) => request(`/employees?${new URLSearchParams(params)}`),
  get:    (id) => request(`/employees/${id}`),
  create: (data) => request('/employees', { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) => request(`/employees/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  departments: () => request('/departments'),
};

// ── Leave ─────────────────────────────────────────────────────────────────────
export const leaveApi = {
  balance:  () => request('/leaves/balance'),
  list:     (params = {}) => request(`/leaves?${new URLSearchParams(params)}`),
  apply:    (data) => request('/leaves', { method: 'POST', body: JSON.stringify(data) }),
  action:   (id, action, remarks) => request(`/leaves/${id}/action`, { method: 'PATCH', body: JSON.stringify({ action, remarks }) }),
  cancel:    (id) => request(`/leaves/${id}`, { method: 'DELETE' }),
  aiPreview: (data) => request('/leaves/ai-preview', { method: 'POST', body: JSON.stringify(data) }),
};

// ── Attendance ────────────────────────────────────────────────────────────────
export const attendanceApi = {
  today:    () => request('/attendance/today'),
  list:     (params = {}) => request(`/attendance?${new URLSearchParams(params)}`),
  clockIn:  (status = 'present') => request('/attendance/clock-in', { method: 'POST', body: JSON.stringify({ status }) }),
  clockOut: () => request('/attendance/clock-out', { method: 'POST', body: '{}' }),
  teamToday:() => request('/attendance/team-today'),
};

// ── Payroll ───────────────────────────────────────────────────────────────────
export const payrollApi = {
  myPayslips:  () => request('/payroll/my-payslips'),
  latest:      () => request('/payroll/my-payslips/latest'),
  all:         (params = {}) => request(`/payroll/all?${new URLSearchParams(params)}`),
  generate:    (params) => request(`/payroll/generate?${new URLSearchParams(params)}`, { method: 'POST' }),
  markPaid:    (id) => request(`/payroll/${id}/mark-paid`, { method: 'PATCH' }),
};

// ── Policies ──────────────────────────────────────────────────────────────────
export const policyApi = {
  list:   (params = {}) => request(`/policies?${new URLSearchParams(params)}`),
  get:    (id) => request(`/policies/${id}`),
  create: (data) => request('/policies', { method: 'POST', body: JSON.stringify(data) }),
};

// ── Chat ──────────────────────────────────────────────────────────────────────
export const chatApi = {
  send:    (message, session_id) => request('/chat', { method: 'POST', body: JSON.stringify({ message, session_id }) }),
  history: (session_id) => request(`/chat/history${session_id ? `?session_id=${session_id}` : ''}`),
};

// ── Dashboard ─────────────────────────────────────────────────────────────────
export const dashboardApi = {
  stats:     () => request('/dashboard/stats'),
  mySummary: () => request('/dashboard/my-summary'),
};

// ── Notifications ─────────────────────────────────────────────────────────────
export const notificationApi = {
  list: () => request('/notifications'),
  markRead: (id) => request(`/notifications/${id}/read`, { method: 'PATCH' }),
};

// ── WebSocket Chat ────────────────────────────────────────────────────────────
export function createChatWS(employeeId, onMessage) {
  const ws = new WebSocket(`ws://localhost:8000/api/v1/chat/ws/${employeeId}`);
  ws.onmessage = (e) => onMessage(JSON.parse(e.data));
  return ws;
}

// ── Announcements ─────────────────────────────────────────────────────────────
export const announcementApi = {
  list:   (limit = 20) => request(`/announcements?limit=${limit}`),
  create: (data) => request('/announcements', { method: 'POST', body: JSON.stringify(data) }),
  delete: (id)   => request(`/announcements/${id}`, { method: 'DELETE' }),
};

// ── Holidays ──────────────────────────────────────────────────────────────────
export const holidayApi = {
  list:   (year) => request(`/holidays${year ? `?year=${year}` : ''}`),
  create: (data) => request('/holidays', { method: 'POST', body: JSON.stringify(data) }),
  delete: (id)   => request(`/holidays/${id}`, { method: 'DELETE' }),
};

// ── Org Chart ─────────────────────────────────────────────────────────────────
export const orgChartApi = {
  get: () => request('/employees/org-chart'),
};

// ── Performance ───────────────────────────────────────────────────────────────
export const performanceApi = {
  // Summary
  summary: () => request('/performance/summary'),

  // Goals
  goals:        (params = {}) => request(`/performance/goals?${new URLSearchParams(params)}`),
  createGoal:   (data) => request('/performance/goals', { method: 'POST', body: JSON.stringify(data) }),
  updateGoal:   (id, data) => request(`/performance/goals/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteGoal:   (id) => request(`/performance/goals/${id}`, { method: 'DELETE' }),

  // KPIs
  kpis:         (params = {}) => request(`/performance/kpis?${new URLSearchParams(params)}`),
  createKpi:    (data) => request('/performance/kpis', { method: 'POST', body: JSON.stringify(data) }),
  updateKpi:    (id, data) => request(`/performance/kpis/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteKpi:    (id) => request(`/performance/kpis/${id}`, { method: 'DELETE' }),

  // Reviews
  reviews:          (params = {}) => request(`/performance/reviews?${new URLSearchParams(params)}`),
  createReview:     (data) => request('/performance/reviews', { method: 'POST', body: JSON.stringify(data) }),
  submitSelfReview: (id, data) => request(`/performance/reviews/${id}/self`, { method: 'PATCH', body: JSON.stringify(data) }),
  submitManagerReview: (id, data) => request(`/performance/reviews/${id}/manager`, { method: 'PATCH', body: JSON.stringify(data) }),
};
