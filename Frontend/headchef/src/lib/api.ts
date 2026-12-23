const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "http://127.0.0.1:8000/api/v1";

const ACCESS_KEY = "headchef_access_token";
const REFRESH_KEY = "headchef_refresh_token";

export interface AuthTokens {
  access: string;
  refresh: string;
}

export function getStoredTokens(): AuthTokens | null {
  if (typeof window === "undefined") return null;
  const access = window.localStorage.getItem(ACCESS_KEY);
  const refresh = window.localStorage.getItem(REFRESH_KEY);
  if (!access || !refresh) return null;
  return { access, refresh };
}

export function setStoredTokens(tokens: AuthTokens) {
  window.localStorage.setItem(ACCESS_KEY, tokens.access);
  window.localStorage.setItem(REFRESH_KEY, tokens.refresh);
}

export function clearStoredTokens() {
  window.localStorage.removeItem(ACCESS_KEY);
  window.localStorage.removeItem(REFRESH_KEY);
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function refreshAccessToken(): Promise<string | null> {
  const tokens = getStoredTokens();
  if (!tokens?.refresh) return null;

  const res = await fetch(`${API_BASE}/auth/token/refresh/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh: tokens.refresh }),
  });

  if (!res.ok) {
    clearStoredTokens();
    return null;
  }

  const data = (await res.json()) as { access: string; refresh?: string };
  setStoredTokens({
    access: data.access,
    refresh: data.refresh ?? tokens.refresh,
  });
  return data.access;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { skipAuth?: boolean; _retried?: boolean } = {}
): Promise<T> {
  const { skipAuth = false, _retried = false, headers, ...rest } = options;
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const tokens = skipAuth ? null : getStoredTokens();

  const res = await fetch(`${API_BASE}${cleanPath}`, {
    ...rest,
    headers: {
      "Content-Type": "application/json",
      ...(tokens?.access ? { Authorization: `Bearer ${tokens.access}` } : {}),
      ...headers,
    },
  });

  if (res.status === 401 && !skipAuth && !_retried) {
    const newAccess = await refreshAccessToken();
    if (newAccess) {
      return apiFetch<T>(path, { ...options, _retried: true });
    }
  }

  const payload = await res.json().catch(() => ({}));

  if (!res.ok) {
    const firstFieldError =
      typeof payload === "object" && payload !== null
        ? Object.values(payload).flat()[0]
        : null;
    const message =
      (payload && typeof payload.detail === "string" && payload.detail) ||
      (typeof firstFieldError === "string" && firstFieldError) ||
      "Something went wrong. Please try again.";
    throw new ApiError(message, res.status);
  }

  return payload as T;
}