import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarDays, CheckCircle2, Clock, Eye, Package, Pencil, Search, Trash2, Wallet } from "lucide-react";
import GenericDataTable from "@/components/GenericDataTable";
import DeleteDialog from "@/components/DeleteDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";
import { cn } from "@/lib/utils";
import { useLocations } from "../Transfer/transferUtils";
import { API_URL, PAYMENT_TYPES, STATUS_STYLES, money, paidOf, dateOnly } from "./purchaseUtils";

const EMPTY = { paymentType: "", warehouseId: "", branchId: "", supplierId: "", dateFrom: "", dateTo: "" };
const CARDS = [
  { key: "", label: "Total", Icon: Package, tone: "text-foreground" },
  { key: "partial", label: "Partial", Icon: Wallet, tone: "text-red-600" },
  { key: "full", label: "Full", Icon: CheckCircle2, tone: "text-emerald-600" },
  { key: "later", label: "Later", Icon: Clock, tone: "text-amber-600" },
];
const SELECT = "h-10 rounded-md border border-input bg-background px-3 text-sm";

export default function Purchases() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { lists, label, nameOf } = useLocations();
  const [filters, setFilters] = useState(EMPTY);
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  const [payments, setPayments] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize: Number(localStorage.getItem("tablePageSize")) || 10,
  });

  const firstPage = () => setPagination((p) => ({ ...p, pageIndex: 0 }));
  const update = (changes) => {
    setFilters((f) => ({ ...f, ...changes }));
    firstPage();
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      if (input.trim() === search) return;
      setSearch(input.trim());
      setPagination((p) => ({ ...p, pageIndex: 0 }));
    }, 400);
    return () => clearTimeout(timer);
  }, [input, search]);

  const query = Object.fromEntries(
    Object.entries({ ...filters, search }).filter(([, v]) => v)
  );
  const { data, isLoading } = useGet({
    key: "purchases",
    url: API_URL,
    params: { ...query, page: pagination.pageIndex + 1, limit: pagination.pageSize },
  });
  // The cards need every matching purchase, whatever the status filter
  const { paymentType: _ignored, ...summaryQuery } = query;
  const { data: allData } = useGet({
    key: ["purchases", "summary"],
    url: API_URL,
    params: { ...summaryQuery, page: 1, limit: 1000 },
  });
  const { data: suppliersData } = useGet({
    key: ["suppliers", "options"],
    url: "/sub_admin/suppliers",
    params: { page: 1, limit: 100 },
  });
  const suppliers = suppliersData?.data?.items ?? [];

  const items = data?.data?.items ?? [];
  const all = allData?.data?.items ?? [];
  const pageCount = Math.max(1, Math.ceil((data?.data?.total ?? 0) / pagination.pageSize));
  const partialSummary = (allData?.data?.total ?? 0) > all.length;

  const columns = useMemo(
    () => [
      {
        accessorKey: "reference",
        header: "Reference",
        cell: ({ row }) => (
          <div className="flex flex-col items-center">
            <span className="font-semibold">{row.original.reference}</span>
            {row.original.source === "stocking" && (
              <span className="text-xs text-muted-foreground">{t("Stocking")}</span>
            )}
          </div>
        ),
      },
      {
        accessorKey: "supplierId",
        header: "Supplier",
        cell: ({ row }) =>
          row.original.supplierName ??
          row.original.supplier?.name ??
          suppliers.find((s) => s.id === row.original.supplierId)?.name ??
          "-",
      },
      {
        accessorKey: "warehouseId",
        header: "Location",
        cell: ({ row }) =>
          row.original.warehouseId
            ? nameOf("warehouse", row.original.warehouseId)
            : nameOf("branch", row.original.branchId),
      },
      {
        accessorKey: "grandTotal",
        header: "Total",
        cell: ({ row }) => <span className="font-bold tabular-nums">{money(row.original.grandTotal)}</span>,
      },
      {
        accessorKey: "payments",
        header: "Paid",
        cell: ({ row }) => (
          <div className="flex flex-col items-center tabular-nums">
            <span className="font-semibold text-emerald-600">{money(paidOf(row.original))}</span>
            <span className="text-xs text-muted-foreground">
              {row.original.payments?.length ?? 0} {t("Payments")}
            </span>
          </div>
        ),
      },
      {
        accessorKey: "paymentType",
        header: "Status",
        cell: ({ row }) => (
          <div className="flex items-center justify-center gap-1.5">
            <span className={cn("rounded-full px-2.5 py-1 text-xs font-bold", STATUS_STYLES[row.original.paymentType])}>
              {t(PAYMENT_TYPES[row.original.paymentType] ?? "-")}
            </span>
            <Button variant="ghost" size="icon" className="h-8 w-8" aria-label={t("Payments")} onClick={() => setPayments(row.original)}>
              <CalendarDays className="h-4 w-4" />
            </Button>
          </div>
        ),
      },
      {
        accessorKey: "createdAt",
        header: "Date",
        cell: ({ row }) => dateOnly(row.original.createdAt),
      },
    ],
    [nameOf, suppliers, t]
  );

  const iconButton = (title, Icon, onClick) => (
    <Button variant="ghost" size="icon" title={t(title)} aria-label={t(title)} onClick={onClick} className="h-8 w-8 rounded-lg text-muted-foreground">
      <Icon className="h-4 w-4" />
    </Button>
  );

  const filterSelect = (key, title, options, extra = {}) => (
    <select aria-label={t(title)} className={SELECT} value={filters[key]} onChange={(e) => update({ [key]: e.target.value, ...extra })}>
      <option value="">{t(title)}</option>
      {options.map(([value, text]) => (
        <option key={value} value={value}>{text}</option>
      ))}
    </select>
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {CARDS.map(({ key, label: title, Icon, tone }) => {
          const rows = key ? all.filter((p) => p.paymentType === key) : all;
          return (
            <button
              key={title}
              type="button"
              aria-pressed={filters.paymentType === key}
              onClick={() => update({ paymentType: key })}
              className={cn(
                "rounded-2xl border bg-gradient-to-br from-card to-muted/40 p-5 text-start shadow-sm transition hover:-translate-y-0.5 hover:shadow-md",
                filters.paymentType === key && "border-foreground"
              )}
            >
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-zinc-800 to-zinc-600 text-white">
                  <Icon className="h-5 w-5" />
                </span>
                <span className={cn("text-sm font-bold", tone)}>{t(title)}</span>
              </div>
              <p className={cn("mt-3 text-2xl font-extrabold tabular-nums", tone)}>
                {money(rows.reduce((s, p) => s + Number(p.grandTotal), 0))}
              </p>
              <p className="text-xs text-muted-foreground">{rows.length} {t("Purchases")}</p>
            </button>
          );
        })}
      </div>
      {partialSummary && (
        <p className="text-xs text-muted-foreground">{t("Card totals cover the first results only.")}</p>
      )}

      <div className="flex flex-wrap gap-3 rounded-2xl border bg-card p-4 shadow-sm">
        <div className="relative min-w-[240px] flex-1">
          <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="ps-9" value={input} onChange={(e) => setInput(e.target.value)} placeholder={t("Search supplier, product or reference")} />
        </div>
        {filterSelect("warehouseId", "All warehouses", lists.warehouse.map((x) => [x.id, label(x)]), { branchId: "" })}
        {filterSelect("branchId", "All branches", lists.branch.map((x) => [x.id, label(x)]), { warehouseId: "" })}
        {filterSelect("supplierId", "All suppliers", suppliers.map((s) => [s.id, s.name]))}
        {["dateFrom", "dateTo"].map((key) => (
          <Input key={key} type="date" aria-label={t(key === "dateFrom" ? "Date From" : "Date To")} className="w-40" value={filters[key]} onChange={(e) => update({ [key]: e.target.value })} />
        ))}
        <Button variant="outline" onClick={() => { setFilters(EMPTY); setInput(""); setSearch(""); firstPage(); }}>
          {t("Reset filters")}
        </Button>
      </div>

      <GenericDataTable
        title="Purchases"
        columns={columns}
        data={items}
        isLoading={isLoading}
        actions={false}
        customActions={(row) => (
          <>
            {iconButton("Details", Eye, () => navigate(`/purchases/${row.id}`))}
            {row.source !== "stocking" && (
              <>
                {iconButton("Edit", Pencil, () => navigate(`/purchases/edit/${row.id}`))}
                {iconButton("Delete", Trash2, () => setDeleteId(row.id))}
              </>
            )}
          </>
        )}
        onAdd={() => navigate("/purchases/add")}
        pagination={pagination}
        setPagination={setPagination}
        pageCount={pageCount}
        hideSearch
      />

      <Dialog open={!!payments} onOpenChange={(open) => !open && setPayments(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("Financial Summary")}</DialogTitle>
          </DialogHeader>
          {(payments?.payments ?? []).map((p, i) => (
            <div key={i} className="flex justify-between rounded-xl bg-emerald-500/10 p-3 text-sm flex-wrap gap-2">
              <span>{dateOnly(p.date)}</span>
              <span className="font-bold text-emerald-600">{money(p.amount)}</span>
            </div>
          ))}
          {payments && (
            <div className="flex justify-between border-t pt-3 text-sm font-semibold flex-wrap gap-2">
              <span>{t("Remaining")}</span>
              <span>{money(Number(payments.grandTotal) - paidOf(payments))}</span>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <DeleteDialog isOpen={!!deleteId} onClose={() => setDeleteId(null)} apiUrl={API_URL} onSuccessKey="purchases" id={deleteId} />
    </div>
  );
}