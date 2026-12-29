import { useEffect, useMemo, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, ListOrdered, Search } from "lucide-react";
import GenericDataTable from "@/components/GenericDataTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";
import { cn } from "@/lib/utils";

const API_URL = "/sub_admin/ledger";
const SUMMARY_LIMIT = 1000;
const EMPTY = { transactionType: "", actionType: "", dateFrom: "", dateTo: "", reference: "" };
const TRANSACTION_TYPES = {
  purchase: "Purchase",
  sale: "Sale",
  expense: "Expense",
  waste: "Waste",
  adjustment: "Adjustment",
  return: "Return",
};
const ACTION_TYPES = { debit: "Debit", credit: "Credit" };
const SELECT = "h-10 rounded-md border border-input bg-background px-3 text-sm";

const money = (value) =>
  Number(value ?? 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export default function Ledger() {
  const { t } = useI18n();
  const [filters, setFilters] = useState(EMPTY);
  const [input, setInput] = useState({ search: "", reference: "" });
  const [search, setSearch] = useState("");
  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize: Number(localStorage.getItem("tablePageSize")) || 10,
  });

  const firstPage = () => setPagination((p) => ({ ...p, pageIndex: 0 }));
  const update = (changes) => {
    setFilters((f) => ({ ...f, ...changes }));
    firstPage();
  };

  // Wait until typing stops before sending search and reference
  useEffect(() => {
    const timer = setTimeout(() => {
      const nextSearch = input.search.trim();
      const reference = input.reference.trim();
      if (nextSearch === search && reference === filters.reference) return;
      setSearch(nextSearch);
      setFilters((f) => ({ ...f, reference }));
      setPagination((p) => ({ ...p, pageIndex: 0 }));
    }, 400);
    return () => clearTimeout(timer);
  }, [input, search, filters.reference]);

  const query = Object.fromEntries(
    Object.entries({ ...filters, search }).filter(([, v]) => v)
  );
  const { data, isLoading, isError } = useGet({
    key: "ledger",
    url: API_URL,
    params: { ...query, page: pagination.pageIndex + 1, limit: pagination.pageSize },
  });
  const { data: allData } = useGet({
    key: ["ledger", "summary"],
    url: API_URL,
    params: { ...query, page: 1, limit: SUMMARY_LIMIT },
  });

  const items = data?.data?.items ?? [];
  const total = data?.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / pagination.pageSize));
  const all = allData?.data?.items ?? [];
  const sum = (type) =>
    all.filter((r) => r.actionType === type).reduce((s, r) => s + Number(r.amount), 0);

  const columns = useMemo(
    () => [
      { accessorKey: "date", header: "Date" },
      {
        accessorKey: "transactionType",
        header: "Transaction",
        cell: ({ row }) => (
          <span className="rounded-full border px-2.5 py-1 text-xs font-semibold">
            {t(TRANSACTION_TYPES[row.original.transactionType] ?? row.original.transactionType)}
          </span>
        ),
      },
      {
        accessorKey: "reference",
        header: "Reference",
        // Clicking a reference shows every row of that document
        cell: ({ row }) => (
          <button
            type="button"
            className="font-mono underline-offset-4 hover:underline"
            onClick={() => setInput((i) => ({ ...i, reference: String(row.original.reference) }))}
          >
            {row.original.reference}
          </button>
        ),
      },
      {
        accessorKey: "name",
        header: "Product",
        cell: ({ row }) => (
          <div className="flex flex-col items-center">
            <span className="font-semibold">{row.original.name || "-"}</span>
            <span className="font-mono text-xs text-muted-foreground" dir="ltr">
              {[row.original.code, row.original.scanCode].filter(Boolean).join(" · ")}
            </span>
          </div>
        ),
      },
      ...["debit", "credit"].map((type) => ({
        id: type,
        accessorKey: "amount",
        header: ACTION_TYPES[type],
        cell: ({ row }) =>
          row.original.actionType === type ? (
            <span
              className={cn(
                "font-bold tabular-nums",
                type === "debit" ? "text-emerald-600" : "text-red-600"
              )}
            >
              {money(row.original.amount)}
            </span>
          ) : (
            "-"
          ),
      })),
    ],
    [t]
  );

  const filterSelect = (key, placeholder, options) => (
    <select
      aria-label={t(placeholder)}
      className={SELECT}
      value={filters[key]}
      onChange={(e) => update({ [key]: e.target.value })}
    >
      <option value="">{t(placeholder)}</option>
      {Object.entries(options).map(([value, label]) => (
        <option key={value} value={value}>
          {t(label)}
        </option>
      ))}
    </select>
  );

  const cards = [
    { title: "Entries", value: total.toLocaleString("en-US"), Icon: ListOrdered, tone: "text-foreground" },
    { title: "Debit", value: money(sum("debit")), Icon: ArrowDownLeft, tone: "text-emerald-600" },
    { title: "Credit", value: money(sum("credit")), Icon: ArrowUpRight, tone: "text-red-600" },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {cards.map(({ title, value, Icon, tone }) => (
          <div key={title} className="flex items-center gap-4 rounded-2xl border bg-gradient-to-br from-card to-muted/40 p-5 shadow-sm">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-zinc-800 to-zinc-600 text-white">
              <Icon className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs text-muted-foreground">{t(title)}</p>
              <p className={cn("text-2xl font-extrabold tabular-nums", tone)}>{value}</p>
            </div>
          </div>
        ))}
      </div>
      {total > SUMMARY_LIMIT && (
        <p className="text-xs text-muted-foreground">
          {t("Debit and credit totals cover the first 1000 entries only.")}
        </p>
      )}

      <div className="flex flex-wrap gap-3 rounded-2xl border bg-card p-4 shadow-sm">
        <div className="relative min-w-[240px] flex-1">
          <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="ps-9"
            value={input.search}
            onChange={(e) => setInput((i) => ({ ...i, search: e.target.value }))}
            placeholder={t("Search by name, code or scan code")}
          />
        </div>
        <Input
          className="w-40"
          value={input.reference}
          onChange={(e) => setInput((i) => ({ ...i, reference: e.target.value }))}
          placeholder={t("Exact reference")}
        />
        {filterSelect("transactionType", "All transactions", TRANSACTION_TYPES)}
        {filterSelect("actionType", "Debit and credit", ACTION_TYPES)}
        {[
          ["dateFrom", "Date From"],
          ["dateTo", "Date To"],
        ].map(([key, title]) => (
          <Input
            key={key}
            type="date"
            aria-label={t(title)}
            className="w-40"
            value={filters[key]}
            onChange={(e) => update({ [key]: e.target.value })}
          />
        ))}
        <Button
          variant="outline"
          onClick={() => {
            setFilters(EMPTY);
            setInput({ search: "", reference: "" });
            setSearch("");
            firstPage();
          }}
        >
          {t("Reset filters")}
        </Button>
      </div>

      {isError && (
        <p role="alert" className="text-sm text-destructive">
          {t("Could not load the ledger.")}
        </p>
      )}

      <GenericDataTable
        title="Ledger"
        columns={columns}
        data={items}
        isLoading={isLoading}
        actions={false}
        pagination={pagination}
        setPagination={setPagination}
        pageCount={pageCount}
        hideSearch
      />
    </div>
  );
}