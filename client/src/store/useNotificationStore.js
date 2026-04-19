import { create } from 'zustand';
import api from '../api/axios.js';

const useNotificationStore = create((set, get) => ({
  notifications: [],
  unread: 0,
  msgUnread: 0,
  loading: false,

  fetch: async () => {
    try {
      const [nRes, mRes] = await Promise.all([
        api.get('/notifications'),
        api.get('/messages/unread'),
      ]);
      set({ notifications: nRes.data.notifications, unread: nRes.data.unread, msgUnread: mRes.data.unread });
    } catch {}
  },

  markRead: async (id) => {
    await api.put(`/notifications/${id}/read`);
    set((s) => ({
      notifications: s.notifications.map((n) => n.id === id ? { ...n, readAt: new Date().toISOString() } : n),
      unread: Math.max(0, s.unread - 1),
    }));
  },

  markAllRead: async () => {
    await api.put('/notifications/read-all');
    set((s) => ({
      notifications: s.notifications.map((n) => ({ ...n, readAt: n.readAt || new Date().toISOString() })),
      unread: 0,
    }));
  },
}));

export default useNotificationStore;
