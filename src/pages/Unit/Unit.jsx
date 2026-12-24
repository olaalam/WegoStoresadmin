import { useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import GenericDataTable from "@/components/GenericDataTable";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";

const API_URL = "/sub_admin/units";
const QUERY_KEY = "units";

export default function Unit() {
  const { t, isRTL } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();

  const [pagination, setPagination] = useState({
    pageIndex: location.state?.pageIndex ?? 0,
    pageSize: Number(localStorage.getItem("tablePageSize")) || 10,
  });

  const params = { page: pagination.pageIndex + 1, limit: pagination.pageSize };
  const { data, isLoading } = useGet({ key: QUERY_KEY, url: API_URL, params });
  // All units, because a row's base unit may be on another page
  const { data: allData } = useGet({
    key: [QUERY_KEY, "options"],
    url: API_URL,
    params: { page: 1, limit: 100 },
  });

  const items = data?.data?.items ?? [];
  const total = data?.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / pagination.pageSize));

  const columns = useMemo(() => {
    const units = allData?.data?.items ?? [];
    const label = (unit) => (isRTL && unit?.nameAr) || unit?.name || "-";

    return [
      { accessorKey: "name", header: "Name" },
      {
        accessorKey: "nameAr",
        header: "Arabic Name",
        cell: ({ row }) => <span dir="rtl">{row.original.nameAr}</span>,
      },
      { accessorKey: "abbreviation", header: "Abbreviation" },
      {
        accessorKey: "baseUnitId",
        header: "Conversion",
        cell: ({ row }) => {
          const { baseUnitId, operator, value } = row.original;
          if (!baseUnitId) {
            return (
              <span className="rounded-full border px-2 py-0.5 text-xs text-muted-foreground">
                {t("Base unit")}
              </span>
            );
          }
          const base = label(units.find((u) => u.id === baseUnitId));
          return (
            <span className="whitespace-nowrap">
              1 {label(row.original)} ={" "}
              {operator === "multiply"
                ? `${Number(value)} × ${base}`
                : `${base} ÷ ${Number(value)}`}
            </span>
          );
        },
      },
      {
        accessorKey: "note",
        header: "Note",
        cell: ({ row }) => row.original.note || "-",
      },
    ];
  }, [allData, isRTL, t]);

  return (
    <GenericDataTable
      title="Units"
      columns={columns}
      data={items}
      isLoading={isLoading}
      queryKey={QUERY_KEY}
      deleteApiUrl={API_URL}
      onAdd={() =>
        navigate("/units/add", { state: { fromPage: pagination.pageIndex } })
      }
      onEdit={(row) =>
        navigate(`/units/edit/${row.id}`, {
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