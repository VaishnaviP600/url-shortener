export interface User {
  id: string;
  email: string;
  username: string;
  is_active: boolean;
  created_at: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
}

export interface URLItem {
  id: string;
  original_url: string;
  short_code: string;
  short_url: string;
  title: string | null;
  is_active: boolean;
  total_clicks: number;
  expires_at: string | null;
  click_limit: number | null;
  created_at: string;
}

export interface CreateURLPayload {
  original_url: string;
  custom_code?: string;
  title?: string;
  expires_at?: string;
  click_limit?: number;
}

export interface Click {
  id: string;
  ip_address: string | null;
  referrer: string | null;
  country: string | null;
  country_code: string | null;
  city: string | null;
  browser: string | null;
  os: string | null;
  device_type: string | null;
  clicked_at: string;
}

export interface AnalyticsSummary {
  total_clicks: number;
  unique_countries: number;
  top_countries: { name: string; count: number }[];
  top_referrers: { name: string; count: number }[];
  top_browsers: { name: string; count: number }[];
  top_devices: { name: string; count: number }[];
  clicks_over_time: { date: string; clicks: number }[];
}

export interface URLWithAnalytics {
  url: URLItem;
  analytics: AnalyticsSummary;
}

export interface DashboardSummary {
  total_urls: number;
  total_clicks: number;
  active_urls: number;
  top_urls: {
    id: string;
    short_code: string;
    title: string;
    clicks: number;
    short_url: string;
  }[];
}
