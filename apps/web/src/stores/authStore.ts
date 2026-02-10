import { create } from "zustand";

// ── Types ──────────────────────────────────────────────

export interface User {
  id: number;
  name: string;
  email: string;
  createdAt?: string;
}

export interface Task {
  id: number;
  title: string;
  description?: string | null;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
  userId: number;
}

interface AuthState {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

interface AuthActions {
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<boolean>;
  restoreSession: () => Promise<void>;
}

// ── Helpers ────────────────────────────────────────────

const API = "/api";
const CLEAR: Partial<AuthState> = {
  user: null,
  accessToken: null,
  isAuthenticated: false,
};

let refreshPromise: Promise<boolean> | null = null;

/** Lightweight fetch for auth-only endpoints (no interceptor needed). */
async function authRequest<T>(
  endpoint: string,
  init?: RequestInit,
): Promise<T> {
  const res = await fetch(`${API}${endpoint}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
    credentials: "include",
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.message || `Request failed: ${res.status}`);
  }

  return res.json();
}

// ── Store ──────────────────────────────────────────────

export const useAuthStore = create<AuthState & AuthActions>()((set, get) => ({
  user: null,
  accessToken: null,
  isAuthenticated: false,
  isLoading: true,

  login: async (email, password) => {
    const { user, accessToken } = await authRequest<{
      user: User;
      accessToken: string;
    }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    set({ user, accessToken, isAuthenticated: true });
  },

  register: async (name, email, password) => {
    const { user, accessToken } = await authRequest<{
      user: User;
      accessToken: string;
    }>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    });
    set({ user, accessToken, isAuthenticated: true });
  },

  logout: async () => {
    const token = get().accessToken;
    try {
      await authRequest("/auth/logout", {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
    } catch {
      /* fire-and-forget */
    }
    set(CLEAR);
  },

  refresh: async () => {
    if (refreshPromise) return refreshPromise;

    refreshPromise = (async () => {
      try {
        const res = await fetch(`${API}/auth/refresh`, {
          method: "POST",
          credentials: "include",
        });
        if (!res.ok) return false;

        const { accessToken }: { accessToken: string } = await res.json();
        set({ accessToken });
        return true;
      } catch {
        return false;
      } finally {
        refreshPromise = null;
      }
    })();

    return refreshPromise;
  },

  restoreSession: async () => {
    try {
      const ok = await get().refresh();
      if (!ok) {
        set({ ...CLEAR, isLoading: false });
        return;
      }

      const user = await authRequest<User>("/auth/profile", {
        headers: { Authorization: `Bearer ${get().accessToken}` },
      });
      set({ user, isAuthenticated: true, isLoading: false });
    } catch {
      set({ ...CLEAR, isLoading: false });
    }
  },
}));

// ── Authenticated fetch ────────────────────────────────
// Lives here because the store owns the token + refresh.

export async function request<T>(
  endpoint: string,
  init?: RequestInit,
): Promise<T> {
  const doFetch = (token: string | null) =>
    fetch(`${API}${endpoint}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(init?.headers as Record<string, string>),
      },
      credentials: "include",
    });

  let res = await doFetch(useAuthStore.getState().accessToken);

  if (res.status === 401) {
    const ok = await useAuthStore.getState().refresh();
    if (ok) res = await doFetch(useAuthStore.getState().accessToken);
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.message || `Request failed: ${res.status}`);
  }

  return res.json();
}
