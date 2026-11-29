import { create } from "zustand";
import { persist } from "zustand/middleware";

export const useAuthStore = create(
  persist(
    (set) => ({
      user: null,
      token: localStorage.getItem("token") || null,
      subdomain: localStorage.getItem("subdomain") || "",

      setAuth: (user, token, subdomain) => {
        if (token) localStorage.setItem("token", token);
        if (subdomain !== undefined) {
          localStorage.setItem("subdomain", subdomain);
        }
        set((state) => ({
          user,
          token,
          subdomain: subdomain !== undefined ? subdomain : state.subdomain,
        }));
      },

      setSubdomain: (subdomain) => {
        localStorage.setItem("subdomain", subdomain);
        set({ subdomain });
      },

      setLogout: () => {
        localStorage.removeItem("token");
        set({ user: null, token: null });
      },
    }),
    { name: "wego-auth-storage" }
  )
);

export default useAuthStore;
