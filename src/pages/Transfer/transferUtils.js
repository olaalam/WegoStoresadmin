import { useCallback, useMemo } from "react";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";

export const API_URL = "/sub_admin/transfers";
export const TYPES = [
  { value: "warehouse", label: "Warehouse" },
  { value: "branch", label: "Branch" },
];
export const PATHS = { warehouse: "warehouses", branch: "branches" };
const OPTIONS_PARAMS = { page: 1, limit: 100 };

export const serialText = (serial) =>
  typeof serial === "object" ? (serial.serial ?? serial.serialNumber) : serial;

export const lineKey = (line) =>
  `${line.productId}:${line.productValueId ?? ""}`;

// Returns Tailwind classes for a transfer status badge
export function getStatusBadgeClass(status) {
  switch (status) {
    case "pending":
      return "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-400";
    case "approved":
    case "completed":
      return "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400";
    case "rejected":
      return "border-destructive/30 bg-destructive/10 text-destructive";
    case "cancelled":
      return "border-border bg-muted text-muted-foreground";
    default:
      return "border-border bg-muted text-muted-foreground";
  }
}
// Warehouses and branches, plus a helper to get a location's display name
export function useLocations() {
  const { isRTL } = useI18n();
  const { data: warehousesData } = useGet({
    key: ["warehouses", "options"],
    url: "/sub_admin/warehouses",
    params: OPTIONS_PARAMS,
  });
  const { data: branchesData } = useGet({
    key: ["branches", "options"],
    url: "/sub_admin/branches",
    params: OPTIONS_PARAMS,
  });

  const lists = useMemo(
    () => ({
      warehouse: warehousesData?.data?.items ?? [],
      branch: branchesData?.data?.items ?? [],
    }),
    [warehousesData, branchesData]
  );

  const label = useCallback(
    (item) => (isRTL && item?.nameAr) || item?.name,
    [isRTL]
  );
  const nameOf = useCallback(
    (type, id) => label(lists[type]?.find((item) => item.id === id)) ?? "-",
    [label, lists]
  );

  return { lists, label, nameOf };
}

// Which destinations are allowed for the chosen source
export function getDestinations(lists, fromType, fromId, toType) {
  const source = lists[fromType]?.find((item) => item.id === fromId);
  if (!source) return [];

  return lists[toType].filter((target) => {
    if (fromType === toType) {
      return (
        source.status === "active" &&
        target.status === "active" &&
        target.id !== fromId
      );
    }
    const warehouse = fromType === "warehouse" ? source : target;
    const branch = fromType === "branch" ? source : target;
    return warehouse.allBranches || warehouse.branchIds?.includes(branch.id);
  });
}