import { useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Package } from "lucide-react";
import GenericDataTable from "@/components/GenericDataTable";
import { Button } from "@/components/ui/button";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";

const API_URL = "/sub_admin/warehouses";
const QUERY_KEY = "warehouses";

export default function Warehouse() {
  const { t, isRTL } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();

  const [pagination, setPagination] = useState({
    pageIndex: location.state?.pageIndex ?? 0,
    pageSize: Number(localStorage.getItem("tablePageSize")) || 10,
  });

  const params = { page: pagination.pageIndex + 1, limit: pagination.pageSize };
  const { data, isLoading } = useGet({ key: QUERY_KEY, url: API_URL, params });
  const { data: branchesData } = useGet({
    key: ["branches", "options"],
    url: "/sub_admin/branches",
    params: { page: 1, limit: 100 },
  });

  const items = data?.data?.items ?? [];
  const total = data?.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / pagination.pageSize));

  const columns = useMemo(() => {
    const branches = branchesData?.data?.items ?? [];

    return [
      { accessorKey: "name", header: "Name" },
      {
        accessorKey: "nameAr",
        header: "Arabic Name",
        cell: ({ row }) => <span dir="rtl">{row.original.nameAr}</span>,
      },
      {
        accessorKey: "branchIds",
        header: "Branches",
        cell: ({ row }) => {
          const { allBranches, branchIds = [] } = row.original;
          if (allBranches) {
            return (
              <span className="rounded-full border px-2 py-0.5 text-xs font-semibold">
                {t("All branches")}
              </span>
            );
          }
          return (
            <div className="flex max-w-[260px] flex-wrap justify-center gap-1">
              {branchIds.map((branchId) => {
                const branch = branches.find((b) => b.id === branchId);
                return (
                  <span
                    key={branchId}
                    className="rounded-md bg-muted px-2 py-0.5 text-xs"
                  >
                    {(isRTL && branch?.nameAr) || branch?.name || "-"}
                  </span>
                );
              })}
            </div>
          );
        },
      },
      {
        accessorKey: "stock",
        header: "Stock",
        cell: ({ row }) => (
          <span className="font-bold tabular-nums">
            {Number(row.original.stock ?? 0).toLocaleString("en-US")}
          </span>
        ),
      },
      // No cell here: GenericDataTable renders the status switch itself
      { accessorKey: "status", header: "Status" },
    ];
  }, [branchesData, isRTL, t]);

  return (
    <GenericDataTable
      title="Warehouses"
      columns={columns}
      data={items}
      isLoading={isLoading}
      queryKey={QUERY_KEY}
      editApiUrl={API_URL}
      deleteApiUrl={API_URL}
      customActions={(row) => (
        <Button
          variant="ghost"
          size="icon"
          title={t("View stock")}
          aria-label={t("View stock")}
          onClick={() => navigate(`/warehouses/${row.id}/stock`)}
          className="h-8 w-8 rounded-lg text-muted-foreground"
        >
          <Package className="h-4 w-4" />
        </Button>
      )}
      onAdd={() =>
        navigate("/warehouses/add", {
          state: { fromPage: pagination.pageIndex },
        })
      }
      onEdit={(row) =>
        navigate(`/warehouses/edit/${row.id}`, {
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