import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import GenericDataTable from "@/components/GenericDataTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";
import { useLocations } from "../Transfer/transferUtils";

const API_URL = "/sub_admin/wasted-products";
const QUERY_KEY = "wasted-products";
const EMPTY_FILTERS = {
  branchId: "",
  warehouseId: "",
  productId: "",
  dateFrom: "",
  dateTo: "",
};

function FilterSelect({ label, value, onChange, options }) {
  const { t } = useI18n();
  return (
    <div className="space-y-1.5">
      <Label>{t(label)}</Label>
      <select
        aria-label={t(label)}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
      >
        <option value="">{t("All")}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {t(option.label)}
          </option>
        ))}
      </select>
    </div>
  );
}

export default function Waste() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { lists, label, nameOf } = useLocations();

  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize: Number(localStorage.getItem("tablePageSize")) || 10,
  });

  const { data, isLoading } = useGet({
    key: QUERY_KEY,
    url: API_URL,
    params: {
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
      ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)),
    },
  });
  const { data: productsData } = useGet({
    key: ["products", "options"],
    url: "/sub_admin/products",
    params: { page: 1, limit: 100 },
  });

  const items = data?.data?.items ?? [];
  const total = data?.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / pagination.pageSize));

  const update = (changes) => {
    setFilters((prev) => ({ ...prev, ...changes }));
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  };

  const toOptions = (list) =>
    list.map((item) => ({ value: item.id, label: label(item) }));

  const columns = useMemo(
    () => [
      {
        accessorKey: "createdAt",
        header: "Date",
        cell: ({ row }) =>
          row.original.createdAt
            ? new Date(row.original.createdAt).toLocaleString(document.documentElement.lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", {
                dateStyle: "medium",
                timeStyle: "short",
              })
            : "-",
      },
      {
        accessorKey: "productName",
        header: "Product",
        cell: ({ row }) => row.original.productName ?? "-",
      },
      {
        accessorKey: "warehouseId",
        header: "Location",
        cell: ({ row }) => {
          const { warehouseId, branchId } = row.original;
          return (
            <div className="flex flex-col">
              <span className="font-semibold">
                {warehouseId
                  ? nameOf("warehouse", warehouseId)
                  : nameOf("branch", branchId)}
              </span>
              <span className="text-xs text-muted-foreground">
                {t(warehouseId ? "Warehouse" : "Branch")}
              </span>
            </div>
          );
        },
      },
      {
        accessorKey: "quantity",
        header: "Quantity",
        cell: ({ row }) => (
          <span className="font-bold tabular-nums text-red-600">
            {row.original.quantity}
          </span>
        ),
      },
      {
        accessorKey: "stockingId",
        header: "Source",
        cell: ({ row }) => (
          <span className="rounded-full border px-2 py-0.5 text-xs">
            {t(row.original.stockingId ? "Stocking" : "Manual")}
          </span>
        ),
      },
      {
        accessorKey: "note",
        header: "Note",
        cell: ({ row }) => row.original.note || "-",
      },
    ],
    [nameOf, t]
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 rounded-2xl border bg-card p-4 sm:grid-cols-2 lg:grid-cols-3">
        {/* A record has one location, so picking one filter clears the other */}
        <FilterSelect
          label="Warehouse"
          value={filters.warehouseId}
          onChange={(v) => update({ warehouseId: v, branchId: "" })}
          options={toOptions(lists.warehouse)}
        />
        <FilterSelect
          label="Branch"
          value={filters.branchId}
          onChange={(v) => update({ branchId: v, warehouseId: "" })}
          options={toOptions(lists.branch)}
        />
        <FilterSelect
          label="Product"
          value={filters.productId}
          onChange={(v) => update({ productId: v })}
          options={toOptions(productsData?.data?.items ?? [])}
        />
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
        title="Wasted Products"
        columns={columns}
        data={items}
        isLoading={isLoading}
        queryKey={QUERY_KEY}
        deleteApiUrl={API_URL}
        onAdd={() => navigate("/wasted-products/add")}
        onEdit={(row) => navigate(`/wasted-products/edit/${row.id}`)}
        pagination={pagination}
        setPagination={setPagination}
        pageCount={pageCount}
        hideSearch
      />
    </div>
  );
}