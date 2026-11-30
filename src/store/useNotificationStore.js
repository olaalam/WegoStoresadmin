import { create } from "zustand";

/**
 * Global notification store for unread count + live notifications list.
 * The Layout refreshes unread counts from the API and Socket.IO events.
 */
export const useNotificationStore = create((set, get) => ({
  unreadCount: 0,
  liveNotifications: [], // most-recent first, capped at 20

  setUnreadCount: (count) => set({ unreadCount: count }),

  addLive: (notif) =>
    set((s) => ({
      unreadCount: s.unreadCount + 1,
      liveNotifications: [notif, ...s.liveNotifications].slice(0, 20),
    })),

  markAllRead: () => set({ unreadCount: 0 }),

  clear: () => set({ unreadCount: 0, liveNotifications: [] }),
}));

export default useNotificationStore;
