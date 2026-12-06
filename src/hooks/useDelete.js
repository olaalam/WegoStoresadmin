import {
  useMutation as useTanstackMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import api, { extractApiError } from "@/lib/axios";
import { useI18n } from "@/i18n/I18nProvider";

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
  const { t } = useI18n();

  return useTanstackMutation({
    mutationFn: async (variables) => {
      const hasPayload = variables && typeof variables === "object";
      const hasData =
        hasPayload && Object.prototype.hasOwnProperty.call(variables, "data");
      const id =
        hasPayload &&
        (hasData || Object.prototype.hasOwnProperty.call(variables, "id"))
          ? variables.id
          : variables;
      const data = hasPayload ? variables.data : undefined;
      const endpoint =
        typeof url === "function"
          ? url(variables)
          : id !== undefined && id !== null
            ? `${url}/${id}`
            : url;

      const { data: response } = await api.delete(
        endpoint,
        data ? { data } : undefined
      );
      return response;
    },
    onSuccess: (data, variables, context) => {
      invalidateKeys.forEach((key) => {
        queryClient.invalidateQueries({
          queryKey: Array.isArray(key) ? key : [key],
        });
      });

      toast.success(t(data?.data?.message || successMessage));
      onSuccess?.(data, variables, context);
    },
    onError: (error, variables, context) => {
      toast.error(t(extractApiError(error, errorMessage)));
      onError?.(error, variables, context);
    },
    ...options,
  });
}
