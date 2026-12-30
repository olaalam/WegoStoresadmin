import { useCallback, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Calendar,
  Eye,
  Filter,
  RotateCcw,
  Store,
  Warehouse,
} from "lucide-react";
import GenericDataTable from "@/components/GenericDataTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";
import { API_URL, TYPES, useLocations } from "./transferUtils";

const EMPTY_FILTERS = {
  fromType: "",
  fromId: "",
  toType: "",
  toId: "",
  productId: "",
  dateFrom: "",
  dateTo: "",
};

function FilterSelect({ label, value, onChange, options, disabled }) {
  const { t } = useI18n();
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-medium text-muted-foreground">
        {t(label)}
      </Label>
      <select
        aria-label={t(label)}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50"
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

function LocationCell({ type, name, t }) {
  const isWarehouse = type === "warehouse";
  const Icon = isWarehouse ? Warehouse : Store;
  return (
    <div className="flex items-center gap-2.5">
      <div
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
          isWarehouse
            ? "border-blue-200 bg-blue-50 text-blue-600 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-400"
            : "border-violet-200 bg-violet-50 text-violet-600 dark:border-violet-900/50 dark:bg-violet-950/40 dark:text-violet-400"
        }`}
      >
        <Icon className="h-4 w-4" />
      </div>
      <div className="flex min-w-0 flex-col">
        <span className="truncate text-sm font-semibold text-foreground">
          {name}
        </span>
        <span className="text-xs text-muted-foreground">
          {t(isWarehouse ? "Warehouse" : "Branch")}
        </span>
      </div>
    </div>
  );
}

export default function Transfer() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { lists, label, nameOf } = useLocations();

  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize: Number(localStorage.getItem("tablePageSize")) || 10,
  });

  const activeFilterCount = useMemo(
    () => Object.values(filters).filter(Boolean).length,
    [filters]
  );

  const { data, isLoading } = useGet({
    key: "transfers",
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

  const locationOptions = (type) =>
    (lists[type] ?? []).map((item) => ({ value: item.id, label: label(item) }));

  const columns = useMemo(
    () => [
      {
        accessorKey: "createdAt",
        header: "Date",
        cell: ({ row }) => {
          const date = new Date(row.original.createdAt);
          return (
            <div className="flex items-center gap-2 text-sm">
              <Calendar className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              <div className="flex flex-col">
                <span className="font-medium tabular-nums">
                  {date.toLocaleDateString(document.documentElement.lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", { dateStyle: "medium" })}
                </span>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {date.toLocaleTimeString(document.documentElement.lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", { timeStyle: "short" })}
                </span>
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: "fromId",
        header: "From",
        cell: ({ row }) => (
          <LocationCell
            type={row.original.fromType}
            name={
              row.original.fromName ??
              nameOf(row.original.fromType, row.original.fromId)
            }
            t={t}
          />
        ),
      },
      {
        id: "routeArrow",
        header: "",
        cell: () => (
          <ArrowRight className="mx-auto h-4 w-4 text-muted-foreground/60 rtl:rotate-180" />
        ),
      },
      {
        accessorKey: "toId",
        header: "To",
        cell: ({ row }) => (
          <LocationCell
            type={row.original.toType}
            name={
              row.original.toName ??
              nameOf(row.original.toType, row.original.toId)
            }
            t={t}
          />
        ),
      },
      {
        accessorKey: "reason",
        header: "Reason",
        cell: ({ row }) => (
          <span className="line-clamp-2 max-w-[260px] text-sm text-muted-foreground">
            {row.original.reason || "—"}
          </span>
        ),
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
        onClick={() => navigate(`/transfers/${row.id}`)}
        className="h-8 w-8 rounded-lg text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
      >
        <Eye className="h-4 w-4" />
      </Button>
    ),
    [navigate, t]
  );

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border bg-card p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b pb-3">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-semibold">{t("Filters")}</h2>
            {activeFilterCount > 0 && (
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary tabular-nums">
                {activeFilterCount}
              </span>
            )}
          </div>
          {activeFilterCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-8 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
              onClick={() => update(EMPTY_FILTERS)}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {t("Reset filters")}
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {["from", "to"].map((side) => {
            const isFrom = side === "from";
            const type = filters[`${side}Type`];
            return (
              <div key={side} className="contents">
                <FilterSelect
                  label={isFrom ? "From Type" : "To Type"}
                  value={type}
                  onChange={(v) =>
                    update({ [`${side}Type`]: v, [`${side}Id`]: "" })
                  }
                  options={TYPES.map((o) => ({ ...o, label: t(o.label) }))}
                />
                <FilterSelect
                  label={isFrom ? "From" : "To"}
                  value={filters[`${side}Id`]}
                  onChange={(v) => update({ [`${side}Id`]: v })}
                  options={locationOptions(type)}
                  disabled={!type}
                />
              </div>
            );
          })}

          <FilterSelect
            label="Product"
            value={filters.productId}
            onChange={(v) => update({ productId: v })}
            options={(productsData?.data?.items ?? []).map((p) => ({
              value: p.id,
              label: label(p),
            }))}
          />

          {[
            ["dateFrom", "Date From"],
            ["dateTo", "Date To"],
          ].map(([key, title]) => (
            <div key={key} className="space-y-1.5">
              <Label
                htmlFor={key}
                className="text-xs font-medium text-muted-foreground"
              >
                {t(title)}
              </Label>
              <Input
                id={key}
                type="date"
                className="h-9 rounded-lg"
                value={filters[key]}
                onChange={(e) => update({ [key]: e.target.value })}
              />
            </div>
          ))}

          <div className="flex items-end">
            <Button
              variant="outline"
              disabled={activeFilterCount === 0}
              className="h-9 w-full gap-1.5 rounded-lg"
              onClick={() => update(EMPTY_FILTERS)}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {t("Reset filters")}
            </Button>
          </div>
        </div>
      </section>

      <GenericDataTable
        title="Transfers"
        columns={columns}
        data={items}
        isLoading={isLoading}
        actions={false}
        customActions={renderActions}
        onAdd={() => navigate("/transfers/add")}
        pagination={pagination}
        setPagination={setPagination}
        pageCount={pageCount}
        hideSearch
      />
    </div>
  );
}