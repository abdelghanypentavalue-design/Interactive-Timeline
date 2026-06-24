import { create } from 'zustand';
import { api } from '../lib/api';
import type { Admin } from '../types';

interface AuthState {
  admin: Admin | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  admin: null,
  isLoading: true,
  isAuthenticated: false,

  login: async (email, password) => {
    const result = await api.auth.login(email, password);
    localStorage.setItem('token', result.token);
    set({ admin: result.admin, isAuthenticated: true });
  },

  logout: async () => {
    await api.auth.logout().catch(() => {});
    localStorage.removeItem('token');
    set({ admin: null, isAuthenticated: false });
  },

  checkAuth: async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      set({ isLoading: false, isAuthenticated: false });
      return;
    }
    try {
      const admin = await api.auth.me();
      set({ admin, isAuthenticated: true, isLoading: false });
    } catch {
      localStorage.removeItem('token');
      set({ admin: null, isAuthenticated: false, isLoading: false });
    }
  },
}));
