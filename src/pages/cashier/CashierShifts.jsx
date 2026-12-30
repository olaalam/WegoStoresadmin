import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import GenericDataTable from "@/components/GenericDataTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";
import { cn } from "@/lib/utils";

const API_URL = "/sub_admin/cashier-shifts";
const QUERY_KEY = "cashier-shifts";
const FILTER_KEYS = [
  "cashierId",
  "pointOfSaleId",
  "shiftId",
  "dateFrom",
  "dateTo",
  "open",
];
const OPTIONS_PARAMS = { page: 1, limit: 100 };

const formatMoney = (value) =>
  value == null
    ? "-"
    : Number(value).toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleString(document.documentElement.lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "-";

// gap = balance - collected: positive means cash is missing, negative is extra
function Gap({ value }) {
  const { t } = useI18n();
  if (value == null) return "-";
  const gap = Number(value);
  return (
    <span
      className={cn(
        "font-semibold tabular-nums",
        gap > 0 && "text-red-600",
        gap < 0 && "text-amber-600",
        gap === 0 && "text-emerald-600"
      )}
    >
      {formatMoney(Math.abs(gap))}
      {gap !== 0 && ` ${t(gap > 0 ? "short" : "over")}`}
    </span>
  );
}

function FilterSelect({ label, value, onChange, options }) {
  const { t } = useI18n();
  const allValue = "__all_select_value__";
  return (
    <div className="space-y-1.5">
      <Label>{t(label)}</Label>
      <Select
        value={value || allValue}
        onValueChange={(selectedValue) =>
          onChange(selectedValue === allValue ? "" : selectedValue)
        }
      >
        <SelectTrigger aria-label={t(label)} className="w-full">
          <SelectValue placeholder={t("All")} />
        </SelectTrigger>
        <SelectContent position="popper" className="w-[var(--radix-select-trigger-width)]">
          <SelectItem value={allValue}>{t("All")}</SelectItem>
          {options.map((option) => (
            <SelectItem key={option.value} value={String(option.value)}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export default function CashierShifts() {
  const { t } = useI18n();
  // Filters live in the URL, so the cashier list can link here pre-filtered
  const [searchParams, setSearchParams] = useSearchParams();

  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize: Number(localStorage.getItem("tablePageSize")) || 10,
  });

  const filters = Object.fromEntries(
    FILTER_KEYS.map((key) => [key, searchParams.get(key) ?? ""])
  );
  const params = {
    page: pagination.pageIndex + 1,
    limit: pagination.pageSize,
    ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== "")),
  };

  const { data, isLoading } = useGet({ key: QUERY_KEY, url: API_URL, params });
  const { data: cashiersData } = useGet({
    key: ["cashiers", "options"],
    url: "/sub_admin/cashiers",
    params: OPTIONS_PARAMS,
  });
  const { data: posData } = useGet({
    key: ["points-of-sale", "options"],
    url: "/sub_admin/points-of-sale",
    params: OPTIONS_PARAMS,
  });
  const { data: shiftsData } = useGet({
    key: ["shifts", "options"],
    url: "/sub_admin/shifts",
    params: OPTIONS_PARAMS,
  });

  const items = data?.data?.items ?? [];
  const total = data?.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / pagination.pageSize));

  const toOptions = (response) =>
    (response?.data?.items ?? []).map((i) => ({ value: i.id, label: i.name }));

  const setFilter = (key, value) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true }
    );
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  };

  const resetFilters = () => {
    setSearchParams({}, { replace: true });
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  };

  const columns = useMemo(() => {
    const money = (key, header) => ({
      accessorKey: key,
      header,
      cell: ({ row }) => (
        <span className="tabular-nums">{formatMoney(row.original[key])}</span>
      ),
    });

    return [
      { accessorKey: "pointOfSaleName", header: "Point of Sale" },
      { accessorKey: "shiftName", header: "Shift" },
      {
        accessorKey: "startTime",
        header: "Started",
        cell: ({ row }) => formatDate(row.original.startTime),
      },
      {
        accessorKey: "endTime",
        header: "Ended",
        cell: ({ row }) =>
          row.original.endTime ? (
            formatDate(row.original.endTime)
          ) : (
            <span className="font-semibold text-emerald-600">{t("Open")}</span>
          ),
      },
      {
        accessorKey: "cashiers",
        header: "Cashiers (balance / collected / gap)",
        cell: ({ row }) => (
          <div className="space-y-1 text-start">
            {(row.original.cashiers ?? []).map((c) => (
              <div key={c.cashierId} className="whitespace-nowrap text-xs">
                <span className="font-semibold">{c.cashierName}</span>:{" "}
                {formatMoney(c.balance)} / {formatMoney(c.cashCollected)} /{" "}
                <Gap value={c.cashGap} />
              </div>
            ))}
          </div>
        ),
      },
      money("balance", "Balance"),
      money("cashCollected", "Collected"),
      {
        accessorKey: "cashGap",
        header: "Gap",
        cell: ({ row }) => <Gap value={row.original.cashGap} />,
      },
      {
        accessorKey: "closedBy",
        header: "Closed By",
        cell: ({ row }) =>
          row.original.closedBy ? t(row.original.closedBy) : "-",
      },
    ];
  }, [t]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 rounded-2xl border bg-card p-4 sm:grid-cols-2 lg:grid-cols-3">
        <FilterSelect
          label="Cashier"
          value={filters.cashierId}
          onChange={(v) => setFilter("cashierId", v)}
          options={toOptions(cashiersData)}
        />
        <FilterSelect
          label="Point of Sale"
          value={filters.pointOfSaleId}
          onChange={(v) => setFilter("pointOfSaleId", v)}
          options={toOptions(posData)}
        />
        <FilterSelect
          label="Shift"
          value={filters.shiftId}
          onChange={(v) => setFilter("shiftId", v)}
          options={toOptions(shiftsData)}
        />
        {[
          ["dateFrom", "Date From"],
          ["dateTo", "Date To"],
        ].map(([key, label]) => (
          <div key={key} className="space-y-1.5">
            <Label htmlFor={key}>{t(label)}</Label>
            <Input
              id={key}
              type="date"
              value={filters[key]}
              min={key === "dateTo" ? filters.dateFrom : undefined}
              max={key === "dateFrom" ? filters.dateTo : undefined}
              onChange={(e) => setFilter(key, e.target.value)}
            />
          </div>
        ))}
        <FilterSelect
          label="State"
          value={filters.open}
          onChange={(v) => setFilter("open", v)}
          options={[
            { value: "true", label: t("Open") },
            { value: "false", label: t("Closed") },
          ]}
        />
        <Button
          variant="outline"
          onClick={resetFilters}
          className="sm:col-span-2 sm:justify-self-end lg:col-span-3"
        >
          {t("Reset filters")}
        </Button>
      </div>

      <GenericDataTable
        title="Cashier Shifts Report"
        columns={columns}
        data={items}
        isLoading={isLoading}
        queryKey={QUERY_KEY}
        actions={false}
        pagination={pagination}
        setPagination={setPagination}
        pageCount={pageCount}
        hideSearch
      />
    </div>
  );
}