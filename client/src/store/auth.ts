import { create } from 'zustand';
import { User, AuthState } from '../types';
import { apiClient } from '../services/api';

export const useAuthStore = create<
  AuthState & {
    register: (email: string, name: string, password: string) => Promise<void>;
    login: (email: string, password: string) => Promise<void>;
    logout: () => void;
    loadUser: () => Promise<void>;
  }
>((set) => ({
  user: null,
  accessToken: localStorage.getItem('accessToken'),
  refreshToken: localStorage.getItem('refreshToken'),
  isLoading: false,
  isInitializing: true,
  error: null,

  register: async (email: string, name: string, password: string) => {
    set({ isLoading: true, error: null });
    try {
      const { user, accessToken, refreshToken } = await apiClient.register(
        email,
        name,
        password
      );

      localStorage.setItem('accessToken', accessToken);
      localStorage.setItem('refreshToken', refreshToken);

      set({ user, accessToken, refreshToken, isLoading: false, isInitializing: false });
    } catch (error: any) {
      set({
        error: error.response?.data?.error || 'Registration failed',
        isLoading: false,
        isInitializing: false,
      });
      throw error;
    }
  },

  login: async (email: string, password: string) => {
    set({ isLoading: true, error: null });
    try {
      const { user, accessToken, refreshToken } = await apiClient.login(
        email,
        password
      );

      localStorage.setItem('accessToken', accessToken);
      localStorage.setItem('refreshToken', refreshToken);

      set({ user, accessToken, refreshToken, isLoading: false, isInitializing: false });
    } catch (error: any) {
      set({
        error: error.response?.data?.error || 'Login failed',
        isLoading: false,
        isInitializing: false,
      });
      throw error;
    }
  },

  logout: () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    set({ user: null, accessToken: null, refreshToken: null, isInitializing: false });
  },

  loadUser: async () => {
    const token = localStorage.getItem('accessToken');
    if (!token) {
      set({ isInitializing: false });
      return;
    }

    try {
      const user = await apiClient.getProfile();
      set({ user, isInitializing: false, accessToken: localStorage.getItem('accessToken'), refreshToken: localStorage.getItem('refreshToken') });
    } catch (error) {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      set({ user: null, accessToken: null, refreshToken: null, isInitializing: false });
    }
  },
}));
