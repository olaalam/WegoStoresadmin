import { useCallback, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye } from "lucide-react";
import GenericDataTable from "@/components/GenericDataTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";
import { useLocations } from "../Transfer/transferUtils";

const EMPTY_FILTERS = {
  warehouseId: "",
  branchId: "",
  type: "",
  dateFrom: "",
  dateTo: "",
};

export default function Stocking() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { lists, label, nameOf } = useLocations();

  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize: Number(localStorage.getItem("tablePageSize")) || 10,
  });

  const { data, isLoading } = useGet({
    key: "stocking",
    url: "/sub_admin/stocking",
    params: {
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
      ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)),
    },
  });

  const items = data?.data?.items ?? [];
  const total = data?.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / pagination.pageSize));

  const update = (changes) => {
    setFilters((prev) => ({ ...prev, ...changes }));
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  };

  const columns = useMemo(
    () => [
      {
        accessorKey: "createdAt",
        header: "Date",
        cell: ({ row }) =>
          new Date(row.original.createdAt).toLocaleString(document.documentElement.lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", {
            dateStyle: "medium",
            timeStyle: "short",
          }),
      },
      {
        accessorKey: "warehouseId",
        header: "Location",
        cell: ({ row }) => {
          const { warehouseId, branchId } = row.original;
          return warehouseId
            ? nameOf("warehouse", warehouseId)
            : nameOf("branch", branchId);
        },
      },
      {
        accessorKey: "type",
        header: "Type",
        cell: ({ row }) => t(row.original.type === "full" ? "Full" : "Partial"),
      },
    ],
    [nameOf, t]
  );

  const renderActions = useCallback(
    (row) => (
      <Button
        variant="ghost"
        size="icon"
        title={t("Details")}
        aria-label={t("Details")}
        onClick={() => navigate(`/stocking/${row.id}`)}
        className="h-8 w-8 rounded-lg text-muted-foreground"
      >
        <Eye className="h-4 w-4" />
      </Button>
    ),
    [navigate, t]
  );

  const select = (title, value, onChange, options) => (
    <div className="space-y-1.5">
      <Label>{t(title)}</Label>
      <select
        aria-label={t(title)}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
      >
        <option value="">{t("All")}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {t(o.label)}
          </option>
        ))}
      </select>
    </div>
  );

  const toOptions = (list) =>
    list.map((item) => ({ value: item.id, label: label(item) }));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 rounded-2xl border bg-card p-4 sm:grid-cols-2 lg:grid-cols-3">
        {select(
          "Warehouse",
          filters.warehouseId,
          (v) => update({ warehouseId: v, branchId: "" }),
          toOptions(lists.warehouse)
        )}
        {select(
          "Branch",
          filters.branchId,
          (v) => update({ branchId: v, warehouseId: "" }),
          toOptions(lists.branch)
        )}
        {select("Type", filters.type, (v) => update({ type: v }), [
          { value: "full", label: t("Full") },
          { value: "partial", label: t("Partial") },
        ])}
        {[
          ["dateFrom", "Date From"],
          ["dateTo", "Date To"],
        ].map(([key, title]) => (
          <div key={key} className="space-y-1.5">
            <Label htmlFor={key}>{t(title)}</Label>
            <Input
              id={key}
              type="date"
              value={filters[key]}
              onChange={(e) => update({ [key]: e.target.value })}
            />
          </div>
        ))}
        <Button
          variant="outline"
          className="self-end"
          onClick={() => update(EMPTY_FILTERS)}
        >
          {t("Reset filters")}
        </Button>
      </div>

      <GenericDataTable
        title="Stocking"
        columns={columns}
        data={items}
        isLoading={isLoading}
        actions={false}
        customActions={renderActions}
        onAdd={() => navigate("/stocking/add")}
        pagination={pagination}
        setPagination={setPagination}
        pageCount={pageCount}
        hideSearch
      />
    </div>
  );
}