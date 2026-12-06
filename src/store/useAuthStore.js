import { create } from "zustand";
import { persist } from "zustand/middleware";

export const useAuthStore = create(
  persist(
    (set) => ({
      user: null,
      token: localStorage.getItem("token") || null,
      permissions: [],
      subdomain:
        localStorage.getItem("subdomain") ||
        import.meta.env.VITE_STORE_SUBDOMAIN ||
        "",
      upgrade: false,
      blockedToUpgrade: false,

      setAuth: (
        user,
        token,
        subdomain,
        upgrade = false,
        blockedToUpgrade = false,
        permissions = user?.permissions || []
      ) => {
        if (token) localStorage.setItem("token", token);
        if (subdomain !== undefined) {
          localStorage.setItem("subdomain", subdomain);
        }
        set((state) => ({
          user,
          token,
          permissions: Array.isArray(permissions) ? permissions : [],
          subdomain: subdomain !== undefined ? subdomain : state.subdomain,
          upgrade: Boolean(upgrade),
          blockedToUpgrade: Boolean(blockedToUpgrade),
        }));
      },

      setUpgradeStatus: (upgrade, blockedToUpgrade) =>
        set({
          upgrade: Boolean(upgrade),
          blockedToUpgrade: Boolean(blockedToUpgrade),
        }),

      setSubdomain: (subdomain) => {
        localStorage.setItem("subdomain", subdomain);
        set({ subdomain });
      },

      setLogout: () => {
        localStorage.removeItem("token");
        set({
          user: null,
          token: null,
          permissions: [],
          upgrade: false,
          blockedToUpgrade: false,
        });
      },
    }),
    { name: "wego-auth-storage" }
  )
);

export default useAuthStore;
