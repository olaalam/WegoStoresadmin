import {
  useMutation as useTanstackMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import api, { extractApiError } from "@/lib/axios";

/**
 * Custom DELETE hook wrapping TanStack Query, Axios, and Sonner.
 */
export function useDelete({
  url,
  invalidateKeys = [],
  successMessage = "Deleted successfully",
  errorMessage = "Failed to delete",
  onSuccess,
  onError,
  ...options
}) {
  const queryClient = useQueryClient();

  return useTanstackMutation({
    mutationFn: async (variables) => {
      const endpoint =
        typeof url === "function"
          ? url(variables)
          : variables !== undefined && variables !== null
            ? `${url}/${variables}`
            : url;

      const { data } = await api.delete(endpoint);
      return data;
    },
    onSuccess: (data, variables, context) => {
      invalidateKeys.forEach((key) => {
        queryClient.invalidateQueries({
          queryKey: Array.isArray(key) ? key : [key],
        });
      });

      toast.success(data?.data?.message || successMessage);
      onSuccess?.(data, variables, context);
    },
    onError: (error, variables, context) => {
      toast.error(extractApiError(error, errorMessage));
      onError?.(error, variables, context);
    },
    ...options,
  });
}
