import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import GenericDataTable from "@/components/GenericDataTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";

const API_URL = "/sub_admin/expenses";
const QUERY_KEY = "expenses";
const OPTIONS_PARAMS = { page: 1, limit: 200 };

const EMPTY_FILTERS = {
  pointOfSaleId: "",
  cashierId: "",
  cashierShiftId: "",
  expenseCategoryId: "",
  financialAccountId: "",
  dateFrom: "",
  dateTo: "",
};

const formatMoney = (value) =>
  Number(value ?? 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

function FilterSelect({ label, value, onChange, options, disabled = false }) {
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
        className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm transition-colors focus:border-primary focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
      >
        <option value="">{t("All")}</option>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {t(opt.label)}
          </option>
        ))}
      </select>
    </div>
  );
}

export default function Expenses() {
  const { t } = useI18n();
  const navigate = useNavigate();

  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize: Number(localStorage.getItem("tablePageSize")) || 10,
  });

  const update = (changes) => {
    setFilters((prev) => ({ ...prev, ...changes }));
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  };

  // ── data ──────────────────────────────────────────────────────────────────
  const { data, isLoading } = useGet({
    key: [QUERY_KEY, filters, pagination],
    url: API_URL,
    params: {
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
      ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)),
    },
  });

  const { data: posData } = useGet({
    key: ["points-of-sale", "options"],
    url: "/sub_admin/points-of-sale",
    params: OPTIONS_PARAMS,
  });
  const { data: cashiersData } = useGet({
    key: ["cashiers", "options"],
    url: "/sub_admin/cashiers",
    params: OPTIONS_PARAMS,
  });
  const { data: shiftsData } = useGet({
    key: ["cashier-shifts", "options"],
    url: "/sub_admin/cashier-shifts",
    params: OPTIONS_PARAMS,
  });
  const { data: categoriesData } = useGet({
    key: ["expense-categories", "options"],
    url: "/sub_admin/expense-categories",
    params: OPTIONS_PARAMS,
  });
  const { data: accountsData } = useGet({
    key: ["financial-accounts", "options"],
    url: "/sub_admin/financial-accounts",
    params: OPTIONS_PARAMS,
  });

  const items = data?.data?.items ?? [];
  const total = data?.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / pagination.pageSize));

  const toOptions = (response, labelKey = "name") =>
    (response?.data?.items ?? []).map((i) => ({
      value: i.id,
      label: i[labelKey] ?? i.name,
    }));

  // ── columns ───────────────────────────────────────────────────────────────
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
        accessorKey: "name",
        header: "Name",
        cell: ({ row }) => (
          <div className="text-start">
            <p className="font-semibold">{row.original.name}</p>
            {row.original.nameAr && (
              <p className="text-xs text-muted-foreground" dir="rtl">
                {row.original.nameAr}
              </p>
            )}
          </div>
        ),
      },
      {
        accessorKey: "expenseCategoryId",
        header: "Category",
        cell: ({ row }) => {
          const cat = row.original.expenseCategory ?? row.original.category;
          return (
            <div className="text-start">
              <p>{cat?.name ?? "-"}</p>
              {cat?.nameAr && (
                <p className="text-xs text-muted-foreground" dir="rtl">
                  {cat.nameAr}
                </p>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: "amount",
        header: "Amount",
        cell: ({ row }) => (
          <span className="font-bold tabular-nums text-red-600">
            {formatMoney(row.original.amount)}
          </span>
        ),
      },
      {
        accessorKey: "pointOfSaleName",
        header: "Point of Sale",
        cell: ({ row }) => row.original.pointOfSaleName ?? "-",
      },
      {
        accessorKey: "cashierName",
        header: "Cashier",
        cell: ({ row }) => row.original.cashierName ?? "-",
      },
      {
        accessorKey: "financialAccountName",
        header: "Account",
        cell: ({ row }) => row.original.financialAccountName ?? "-",
      },
      {
        accessorKey: "note",
        header: "Note",
        cell: ({ row }) => (
          <span className="line-clamp-2 max-w-[200px] text-muted-foreground">
            {row.original.note || "-"}
          </span>
        ),
      },
    ],
    []
  );

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="grid grid-cols-1 gap-4 rounded-2xl border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4">
        <FilterSelect
          label="Point of Sale"
          value={filters.pointOfSaleId}
          onChange={(v) =>
            update({ pointOfSaleId: v, cashierShiftId: "", cashierId: "" })
          }
          options={toOptions(posData)}
        />
        <FilterSelect
          label="Cashier"
          value={filters.cashierId}
          onChange={(v) => update({ cashierId: v })}
          options={toOptions(cashiersData)}
        />
        <FilterSelect
          label="Cashier Shift"
          value={filters.cashierShiftId}
          onChange={(v) => update({ cashierShiftId: v })}
          options={(shiftsData?.data?.items ?? []).map((s) => ({
            value: s.id,
            label: s.pointOfSaleName
              ? `${s.pointOfSaleName} – ${s.shiftName ?? s.id}`
              : String(s.id),
          }))}
        />
        <FilterSelect
          label="Category"
          value={filters.expenseCategoryId}
          onChange={(v) => update({ expenseCategoryId: v })}
          options={toOptions(categoriesData)}
        />
        <FilterSelect
          label="Financial Account"
          value={filters.financialAccountId}
          onChange={(v) => update({ financialAccountId: v })}
          options={toOptions(accountsData)}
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
            className="h-9 w-full rounded-lg"
            onClick={() => update(EMPTY_FILTERS)}
          >
            {t("Reset filters")}
          </Button>
        </div>
      </div>

      <GenericDataTable
        title="Expenses"
        columns={columns}
        data={items}
        isLoading={isLoading}
        queryKey={QUERY_KEY}
        deleteApiUrl={API_URL}
        onAdd={() => navigate("/expenses/add")}
        onEdit={(row) => navigate(`/expenses/edit/${row.id}`)}
        pagination={pagination}
        setPagination={setPagination}
        pageCount={pageCount}
        hideSearch
      />
    </div>
  );
}
