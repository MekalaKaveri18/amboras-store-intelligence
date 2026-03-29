import type {
  OverviewData, TopProductsData, RecentActivityData, RevenueChartData, AuthUser,
} from '@/types';

const BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3003';

function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('amboras_token');
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getToken();
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers || {}),
    },
  });
  if (res.status === 401) {
    localStorage.removeItem('amboras_token');
    window.location.href = '/login';
    throw new Error('Unauthorized');
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body?.message || `HTTP ${res.status}`);
  }
  return res.json();
}

export const api = {
  login: async (email: string, password: string) => {
    const data = await apiFetch<{ access_token: string; user: AuthUser }>(
      '/api/v1/auth/login',
      { method: 'POST', body: JSON.stringify({ email, password }) },
    );
    localStorage.setItem('amboras_token', data.access_token);
    return data;
  },
  logout: () => localStorage.removeItem('amboras_token'),
  getOverview: () => apiFetch<OverviewData>('/api/v1/analytics/overview'),
  getTopProducts: () => apiFetch<TopProductsData>('/api/v1/analytics/top-products'),
  getRecentActivity: () => apiFetch<RecentActivityData>('/api/v1/analytics/recent-activity'),
  getRevenueChart: () => apiFetch<RevenueChartData>('/api/v1/analytics/revenue-chart'),
};
