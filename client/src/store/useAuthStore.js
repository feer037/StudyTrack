import { create } from 'zustand';
import api from '../api/axios.js';

const useAuthStore = create((set) => ({
  user: null,
  loading: true,
  token: localStorage.getItem('token'),

  init: async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      set({ user: null, loading: false });
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      set({ user: data.user, loading: false });
    } catch {
      localStorage.removeItem('token');
      set({ user: null, loading: false });
    }
  },

  login: async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('token', data.token);
    api.defaults.headers.common['Authorization'] = `Bearer ${data.token}`;
    set({ user: data.user, token: data.token });
  },

  register: async (name, email, password, role = 'student', teacherCode = '') => {
    const { data } = await api.post('/auth/register', { name, email, password, role, teacherCode });
    localStorage.setItem('token', data.token);
    api.defaults.headers.common['Authorization'] = `Bearer ${data.token}`;
    set({ user: data.user, token: data.token });
  },

  logout: async () => {
    await api.post('/auth/logout').catch(() => {});
    localStorage.removeItem('token');
    delete api.defaults.headers.common['Authorization'];
    set({ user: null, token: null });
  },

  updateUser: (user) => set({ user }),
}));

export default useAuthStore;
