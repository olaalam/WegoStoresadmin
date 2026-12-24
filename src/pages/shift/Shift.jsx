import { useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import GenericDataTable from "@/components/GenericDataTable";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";

const API_URL = "/sub_admin/shifts";
const QUERY_KEY = "shifts";

const toHHmm = (time) => time?.slice(0, 5) ?? "";

export default function Shift() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();

  const [pagination, setPagination] = useState({
    pageIndex: location.state?.pageIndex ?? 0,
    pageSize: Number(localStorage.getItem("tablePageSize")) || 10,
  });

  const params = { page: pagination.pageIndex + 1, limit: pagination.pageSize };
  const { data, isLoading } = useGet({ key: QUERY_KEY, url: API_URL, params });

  const items = data?.data?.items ?? [];
  const total = data?.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / pagination.pageSize));

  const columns = useMemo(() => {
    const time = (key, header) => ({
      accessorKey: key,
      header,
      cell: ({ row }) => (
        <span dir="ltr" className="tabular-nums">
          {toHHmm(row.original[key]) || "-"}
        </span>
      ),
    });

    return [
      { accessorKey: "name", header: "Name" },
      time("startTime", "Start Time"),
      time("maxStartTime", "Max Start Time"),
      {
        accessorKey: "endTime",
        header: "End Time",
        cell: ({ row }) => {
          const { startTime, endTime } = row.original;
          return (
            <div className="flex items-center justify-center gap-2">
              <span dir="ltr" className="tabular-nums">
                {toHHmm(endTime) || "-"}
              </span>
              {toHHmm(endTime) < toHHmm(startTime) && (
                <span className="rounded-full border px-2 py-0.5 text-xs text-muted-foreground">
                  {t("Next day")}
                </span>
              )}
            </div>
          );
        },
      },
      // No cell here: GenericDataTable renders the status switch itself
      { accessorKey: "status", header: "Status" },
    ];
  }, [t]);

  return (
    <GenericDataTable
      title="Shifts"
      columns={columns}
      data={items}
      isLoading={isLoading}
      queryKey={QUERY_KEY}
      editApiUrl={API_URL}
      deleteApiUrl={API_URL}
      onAdd={() =>
        navigate("/shifts/add", { state: { fromPage: pagination.pageIndex } })
      }
      onEdit={(row) =>
        navigate(`/shifts/edit/${row.id}`, {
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