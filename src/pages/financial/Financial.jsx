import { useCallback, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Pencil, Trash2, Wallet } from "lucide-react";
import GenericDataTable from "@/components/GenericDataTable";
import DeleteDialog from "@/components/DeleteDialog";
import { Button } from "@/components/ui/button";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";
import useAuthStore from "@/store/useAuthStore";
import { canAccessRoute } from "@/lib/permissions";

const API_URL = "/sub_admin/financial-accounts";
const QUERY_KEY = "financial-accounts";

const formatMoney = (value) =>
  Number(value ?? 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export default function Financial() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAuthStore((state) => state.user);
  const permissions = useAuthStore((state) => state.permissions);
  const canDelete = canAccessRoute(user, permissions, location.pathname, "delete");

  const [deleteId, setDeleteId] = useState(null);
  const [pagination, setPagination] = useState({
    pageIndex: location.state?.pageIndex ?? 0,
    pageSize: Number(localStorage.getItem("tablePageSize")) || 10,
  });
  const [search, setSearch] = useState("");

  const params = {
    page: pagination.pageIndex + 1,
    limit: pagination.pageSize,
    ...(search.trim() ? { search: search.trim() } : {}),
  };
  const { data, isLoading } = useGet({ key: QUERY_KEY, url: API_URL, params });

  const items = data?.data?.items ?? [];
  const total = data?.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / pagination.pageSize));

  const columns = useMemo(
    () => [
      {
        accessorKey: "name",
        header: "Name",
        cell: ({ row }) => {
          const { icon, name, isDefault } = row.original;
          return (
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted">
                {icon ? (
                  <img src={icon} alt="" className="h-full w-full object-cover" />
                ) : (
                  <Wallet className="h-4 w-4 text-muted-foreground" />
                )}
              </div>
              <span className="font-semibold">{name}</span>
              {isDefault && (
                <span className="rounded-full border px-2 py-0.5 text-xs text-muted-foreground">
                  {t("Default")}
                </span>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: "nameAr",
        header: "Arabic Name",
        cell: ({ row }) => <span dir="rtl">{row.original.nameAr}</span>,
      },
      {
        accessorKey: "startCash",
        header: "Start Cash",
        cell: ({ row }) => (
          <span className="tabular-nums">{formatMoney(row.original.startCash)}</span>
        ),
      },
      {
        accessorKey: "balance",
        header: "Balance",
        cell: ({ row }) => (
          <span className="font-bold tabular-nums">{formatMoney(row.original.balance)}</span>
        ),
      },
      {
        accessorKey: "branches",
        header: "Branches",
        cell: ({ row }) => {
          const branches = row.original.branches ?? [];
          if (!branches.length) return <span className="text-muted-foreground">-</span>;
          return (
            <div className="flex max-w-[240px] flex-wrap justify-center gap-1">
              {branches.map((branch) => (
                <span key={branch.id} className="rounded-md bg-muted px-2 py-0.5 text-xs">
                  {branch.name}
                </span>
              ))}
            </div>
          );
        },
      },
      // No cell here: GenericDataTable renders the status switch itself
      { accessorKey: "status", header: "Status" },
    ],
    [t]
  );

  const handleEdit = useCallback(
    (row) =>
      navigate(`/financial-accounts/edit/${row.id}`, {
        state: { fromPage: pagination.pageIndex },
      }),
    [navigate, pagination.pageIndex]
  );

  // Own action buttons, so delete can be disabled per row
  const renderActions = useCallback(
    (row) => {
      const inUse = row.branches?.length > 0;
      const reason = row.isDefault
        ? t("The default account cannot be deleted")
        : inUse
          ? t("This account is linked to a branch")
          : undefined;

      return (
        <>
          <Button
            variant="ghost"
            size="icon"
            aria-label={t("Edit")}
            onClick={() => handleEdit(row)}
            className="h-8 w-8 rounded-lg text-muted-foreground"
          >
            <Pencil className="h-4 w-4" />
          </Button>
          {canDelete && (
            <span title={reason}>
              <Button
                variant="ghost"
                size="icon"
                aria-label={t("Delete")}
                disabled={!!reason}
                onClick={() => setDeleteId(row.id)}
                className="h-8 w-8 rounded-lg text-muted-foreground hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </span>
          )}
        </>
      );
    },
    [canDelete, handleEdit, t]
  );

  return (
    <>
      <GenericDataTable
        title="Financial Accounts"
        columns={columns}
        data={items}
        isLoading={isLoading}
        queryKey={QUERY_KEY}
        editApiUrl={API_URL}
        actions={false}
        customActions={renderActions}
        onAdd={() =>
          navigate("/financial-accounts/add", { state: { fromPage: pagination.pageIndex } })
        }
        pagination={pagination}
        setPagination={setPagination}
        pageCount={pageCount}
        onSearchChange={setSearch}
      />

      <DeleteDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        apiUrl={API_URL}
        onSuccessKey={QUERY_KEY}
        id={deleteId}
      />
    </>
  );
}