import axios from "axios";
import useAuthStore from "@/store/useAuthStore";
import { getTenantApiUrl, getSubdomainFromHost } from "@/lib/tenantApiUrl";

const apiUrlTemplate =
  import.meta.env.VITE_API_URL ||
  "https://api-{subdomain}.wegostores.com/api";
const baseURL = /^https?:\/\//i.test(apiUrlTemplate)
  ? apiUrlTemplate
  : `https://${apiUrlTemplate}`;

const api = axios.create({
  baseURL,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
  timeout: 20000,
});

api.interceptors.request.use(
  (config) => {
    config.headers = config.headers || {};
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // الأولوية: header صريح، ثم الـ URL، ثم المحفوظ في localStorage
    const subdomain =
      config.headers["x-subdomain"] ||
      getSubdomainFromHost() ||
      localStorage.getItem("subdomain");
    if (subdomain) {
      config.headers["x-subdomain"] = subdomain;
    }

    config.baseURL = getTenantApiUrl(subdomain);
    if (config.method?.toLowerCase() === "get") {
      config.params = {
        ...config.params,
        lang: localStorage.getItem("wego-language") || "en",
      };
    }

    if (config.data instanceof FormData) {
      delete config.headers["Content-Type"];
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("wego-auth-storage");
      if (
        typeof window !== "undefined" &&
        !window.location.pathname.startsWith("/admin/login")
      ) {
        window.location.href = "/admin/login";
      }
    }

    if (error.response?.status === 402) {
      const requestUrl = error.config?.url || "";
      const upgradeEndpoints = [
        "/sub_admin/admins/login",
        "/sub_admin/packages",
        "/sub_admin/packages/order",
      ];
      const isUpgradeEndpoint = upgradeEndpoints.some((endpoint) =>
        requestUrl.includes(endpoint)
      );
      const responseData = error.response.data;

      if (!isUpgradeEndpoint && responseData?.blocked_to_upgrade === true) {
        useAuthStore
          .getState()
          .setUpgradeStatus(responseData.upgrade ?? true, true);
        if (
          typeof window !== "undefined" &&
          window.location.pathname !== "/admin/upgrade"
        ) {
          window.location.assign("/admin/upgrade");
        }
      }
    }

    return Promise.reject(error);
  }
);

export function extractApiError(error, fallback = "Something went wrong") {
  const errData = error?.response?.data?.error;
  if (errData) {
    if (Array.isArray(errData.details) && errData.details.length > 0) {
      return errData.details.map((d) => `${d.field}: ${d.message}`).join(" | ");
    }
    if (typeof errData.message === "string" && errData.message) {
      return errData.message;
    }
  }
  return (
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
}

export default api;