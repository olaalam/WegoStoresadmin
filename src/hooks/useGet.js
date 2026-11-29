import { useQuery } from "@tanstack/react-query";
import api from "@/lib/axios";

/**
 * Custom GET hook wrapping TanStack Query + Axios.
 *
 * @param {Object} config
 * @param {string|Array} config.key - TanStack Query key
 * @param {string} config.url - API endpoint URL
 * @param {Object} [config.params] - Query parameters
 * @param {boolean} [config.enabled=true] - Whether the query runs automatically
 */
export function useGet({ key, url, params, enabled = true, ...options }) {
  const queryKey = Array.isArray(key)
    ? params
      ? [...key, params]
      : key
    : params
      ? [key, params]
      : [key];

  return useQuery({
    queryKey,
    queryFn: async () => {
      const { data } = await api.get(url, { params });
      return data;
    },
    enabled: Boolean(url) && enabled,
    ...options,
  });
}
