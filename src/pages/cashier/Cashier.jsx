import { useCallback, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { History, LogOut } from "lucide-react";
import GenericDataTable from "@/components/GenericDataTable";
import { Button } from "@/components/ui/button";
import { useGet } from "@/hooks/useGet";
import { useMutation } from "@/hooks/useMutation";
import { useI18n } from "@/i18n/I18nProvider";

const API_URL = "/sub_admin/cashiers";
const SHIFTS_URL = "/sub_admin/shifts";
const QUERY_KEY = "cashiers";

const ACCESS_LABELS = { full: "Full", partial: "Partial", none: "None" };

export default function Cashier() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();

  const [pagination, setPagination] = useState({
    pageIndex: location.state?.pageIndex ?? 0,
    pageSize: Number(localStorage.getItem("tablePageSize")) || 10,
  });

  const params = { page: pagination.pageIndex + 1, limit: pagination.pageSize };
  const { data, isLoading } = useGet({ key: QUERY_KEY, url: API_URL, params });
  const { data: shiftsData } = useGet({
    key: ["shifts", "options"],
    url: SHIFTS_URL,
    params: { page: 1, limit: 100 },
  });

  const items = data?.data?.items ?? [];
  const total = data?.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / pagination.pageSize));

  const logout = useMutation({
    url: (vars) => `${API_URL}/${vars.id}/logout`,
    method: "post",
    invalidateKeys: [QUERY_KEY, "points-of-sale", "cashier-shifts"],
    successMessage: "Cashier logged out",
  });
  const { mutate, isPending } = logout;

  const columns = useMemo(() => {
    const shifts = shiftsData?.data?.items ?? [];

    return [
      { accessorKey: "name", header: "Name" },
      {
        accessorKey: "phone",
        header: "Phone",
        cell: ({ row }) => <span dir="ltr">{row.original.phone}</span>,
      },
      {
        accessorKey: "shiftId",
        header: "Shift",
        cell: ({ row }) =>
          shifts.find((s) => s.id === row.original.shiftId)?.name ?? "-",
      },
      {
        accessorKey: "isManager",
        header: "Manager",
        cell: ({ row }) => t(row.original.isManager ? "Yes" : "No"),
      },
      {
        accessorKey: "reportAccess",
        header: "Report Access",
        cell: ({ row }) =>
          t(ACCESS_LABELS[row.original.reportAccess] ?? "None"),
      },
      {
        accessorKey: "pointOfSaleName",
        header: "Current Point of Sale",
        cell: ({ row }) =>
          row.original.pointOfSaleName ? (
            <span className="font-semibold text-emerald-600">
              {row.original.pointOfSaleName}
            </span>
          ) : (
            "-"
          ),
      },
    ];
  }, [shiftsData, t]);

  const renderActions = useCallback(
    (row) => (
      <>
        <Button
          variant="ghost"
          size="icon"
          title={t("Shift history")}
          aria-label={t("Shift history")}
          onClick={() => navigate(`/cashier-shifts?cashierId=${row.id}`)}
          className="h-8 w-8 rounded-lg text-muted-foreground"
        >
          <History className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          title={t("Logout cashier")}
          aria-label={t("Logout cashier")}
          disabled={isPending}
          onClick={() => {
            const message = t("Log out {name}?", { name: row.name });
            if (window.confirm(message)) mutate({ id: row.id, data: undefined });
          }}
          className="h-8 w-8 rounded-lg text-muted-foreground"
        >
          <LogOut className="h-4 w-4" />
        </Button>
      </>
    ),
    [isPending, mutate, navigate, t]
  );

  return (
    <GenericDataTable
      title="Cashiers"
      columns={columns}
      data={items}
      isLoading={isLoading}
      queryKey={QUERY_KEY}
      deleteApiUrl={API_URL}
      customActions={renderActions}
      onAdd={() =>
        navigate("/cashiers/add", { state: { fromPage: pagination.pageIndex } })
      }
      onEdit={(row) =>
        navigate(`/cashiers/edit/${row.id}`, {
          state: { fromPage: pagination.pageIndex },
        })
      }
      pagination={pagination}
      setPagination={setPagination}
      pageCount={pageCount}
      hideSearch
    />
  );
}