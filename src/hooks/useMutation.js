import {
  useMutation as useTanstackMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import api, { extractApiError } from "@/lib/axios";

/**
 * Custom mutation hook (POST / PUT / PATCH) wrapping TanStack Query, Axios, and Sonner.
 */
export function useMutation({
  url,
  method = "post",
  invalidateKeys = [],
  successMessage,
  errorMessage = "Something went wrong",
  onSuccess,
  onError,
  ...options
}) {
  const queryClient = useQueryClient();

  return useTanstackMutation({
    mutationFn: async (variables) => {
      const endpoint = typeof url === "function" ? url(variables) : url;
      const payload =
        variables &&
        typeof variables === "object" &&
        !(variables instanceof FormData) &&
        "data" in variables
          ? variables.data
          : variables;

      const { data } = await api[method.toLowerCase()](endpoint, payload);
      return data;
    },
    onSuccess: (data, variables, context) => {
      invalidateKeys.forEach((key) => {
        queryClient.invalidateQueries({
          queryKey: Array.isArray(key) ? key : [key],
        });
      });

      const msg = data?.data?.message || successMessage;
      if (msg) {
        toast.success(msg);
      }

      onSuccess?.(data, variables, context);
    },
    onError: (error, variables, context) => {
      toast.error(extractApiError(error, errorMessage));
      onError?.(error, variables, context);
    },
    ...options,
  });
}
