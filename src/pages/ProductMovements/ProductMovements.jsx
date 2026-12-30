import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowRight, PackageSearch, Search, ShoppingCart, Truck } from "lucide-react";
import GenericDataTable from "@/components/GenericDataTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";
import { cn } from "@/lib/utils";
import { serialText, useLocations } from "../Transfer/transferUtils";

const EMPTY = { type: "", warehouseId: "", branchId: "", dateFrom: "", dateTo: "" };
const TYPES = {
  sale: { label: "Sale", style: "bg-blue-500/10 text-blue-600" },
  purchase: { label: "Purchase", style: "bg-emerald-500/10 text-emerald-600" },
  transfer: { label: "Transfer", style: "bg-violet-500/10 text-violet-600" },
  waste: { label: "Waste", style: "bg-red-500/10 text-red-600" },
  adjustment: { label: "Adjustment", style: "bg-amber-500/10 text-amber-600" },
  return: { label: "Return", style: "bg-cyan-500/10 text-cyan-600" },
};
const SELECT = "h-10 rounded-md border border-input bg-background px-3 text-sm";

const money = (value) =>
  Number(value ?? 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

function ProductSearch({ onSelect }) {
  const { t } = useI18n();
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setSearch(input.trim()), 400);
    return () => clearTimeout(timer);
  }, [input]);

  // The purchase screen's search matches name, code and scan code
  const { data, isFetching } = useGet({
    key: ["purchase-products", search],
    url: "/sub_admin/purchases/products",
    params: { search },
    enabled: Boolean(search),
  });
  const products = Array.isArray(data?.data) ? data.data : (data?.data?.items ?? []);

  return (
    <div className="relative">
      <Search className="absolute start-3 top-3 h-4 w-4 text-muted-foreground" />
      <Input
        className="ps-9"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder={t("Search product by name, code or scan code")}
      />
      {search && (
        <div className="absolute inset-x-0 top-full z-20 mt-1 max-h-64 divide-y overflow-y-auto rounded-xl border bg-popover shadow-lg">
          {products.map((p) => (
            <button
              key={p.productId}
              type="button"
              onClick={() => {
                onSelect(p.productId);
                setInput("");
                setSearch("");
              }}
              className="flex w-full justify-between gap-3 px-3 py-2 text-start text-sm hover:bg-muted"
            >
              <b>{p.name}</b>
              <span className="font-mono text-muted-foreground">{p.code}</span>
            </button>
          ))}
          {!products.length && (
            <p className="p-3 text-center text-sm text-muted-foreground">
              {t(isFetching ? "Loading..." : "No products found.")}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function Report({ id }) {
  const { t, isRTL } = useI18n();
  const { lists, label } = useLocations();
  const [filters, setFilters] = useState(EMPTY);
  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize: Number(localStorage.getItem("tablePageSize")) || 10,
  });

  const update = (changes) => {
    setFilters((f) => ({ ...f, ...changes }));
    setPagination((p) => ({ ...p, pageIndex: 0 }));
  };

  const { data, isLoading, isError } = useGet({
    key: ["product-movements", id],
    url: `/sub_admin/products/${id}/movements`,
    params: {
      ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)),
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
    },
  });
  const report = data?.data ?? data;
  const items = report?.movements?.items ?? [];
  const total = report?.movements?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / pagination.pageSize));

  const columns = useMemo(() => {
    const name = (x) => (isRTL && x?.nameAr) || x?.name;

    return [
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
        accessorKey: "type",
        header: "Type",
        cell: ({ row }) => (
          <span className={cn("rounded-full px-2.5 py-1 text-xs font-bold", TYPES[row.original.type]?.style)}>
            {t(TYPES[row.original.type]?.label ?? row.original.type)}
          </span>
        ),
      },
      {
        accessorKey: "branchName",
        header: "Location",
        cell: ({ row }) => {
          const { transfer, branchName, warehouseName } = row.original;
          if (!transfer) return branchName ?? warehouseName ?? "-";
          return (
            <div className="flex items-center justify-center gap-1.5 whitespace-nowrap">
              {transfer.from.name}
              <ArrowRight className="h-3.5 w-3.5 text-muted-foreground rtl:rotate-180" />
              {transfer.to.name}
            </div>
          );
        },
      },
      {
        accessorKey: "party",
        header: "Party",
        cell: ({ row }) => row.original.party?.name ?? "-",
      },
      {
        accessorKey: "attributes",
        header: "Variation",
        cell: ({ row }) => (
          <div>
            <p>
              {(row.original.attributes ?? [])
                .map((a) => `${name(a)}: ${name(a.value)}`)
                .join(" / ") || "-"}
            </p>
            {row.original.serials?.length > 0 && (
              <p className="max-w-[220px] break-all font-mono text-xs text-muted-foreground" dir="ltr">
                {row.original.serials.map(serialText).join(", ")}
              </p>
            )}
          </div>
        ),
      },
      {
        accessorKey: "quantity",
        header: "Quantity",
        cell: ({ row }) => {
          const { direction, quantity } = row.original;
          return (
            <span
              dir="ltr"
              className={cn(
                "font-bold tabular-nums",
                direction === "in" && "text-emerald-600",
                direction === "out" && "text-red-600"
              )}
            >
              {direction === "in" ? "+" : direction === "out" ? "-" : ""}
              {quantity}
            </span>
          );
        },
      },
      {
        accessorKey: "unitPrice",
        header: "Unit Price",
        cell: ({ row }) => <span className="tabular-nums">{money(row.original.unitPrice)}</span>,
      },
      {
        accessorKey: "total",
        header: "Total",
        cell: ({ row }) => <span className="font-semibold tabular-nums">{money(row.original.total)}</span>,
      },
      {
        accessorKey: "reference",
        header: "Reference",
        cell: ({ row }) => {
          const { reference, transfer, note } = row.original;
          return (
            <div className="max-w-[200px]">
              {transfer ? (
                <Link className="font-mono underline" to={`/transfers/${transfer.id}`}>
                  {reference}
                </Link>
              ) : (
                <span className="font-mono">{reference ?? "-"}</span>
              )}
              {note && <p className="truncate text-xs text-muted-foreground" title={note}>{note}</p>}
            </div>
          );
        },
      },
    ];
  }, [isRTL, t]);

  const select = (key, placeholder, options, extra = {}) => (
    <select
      aria-label={t(placeholder)}
      className={SELECT}
      value={filters[key]}
      onChange={(e) => update({ [key]: e.target.value, ...extra })}
    >
      <option value="">{t(placeholder)}</option>
      {options.map(([value, text]) => (
        <option key={value} value={value}>
          {text}
        </option>
      ))}
    </select>
  );

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {[
          ["Sales", report?.sales, ShoppingCart, "text-blue-600"],
          ["Purchases", report?.purchases, Truck, "text-emerald-600"],
        ].map(([title, value, Icon, tone]) => (
          <div key={title} className="flex items-center gap-4 rounded-2xl border bg-gradient-to-br from-card to-muted/40 p-5 shadow-sm">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-zinc-800 to-zinc-600 text-white">
              <Icon className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs text-muted-foreground">{t(title)}</p>
              <p className={cn("text-2xl font-extrabold tabular-nums", tone)}>{money(value?.amount)}</p>
              <p className="text-xs text-muted-foreground">
                {t("Quantity")}: {value?.quantity ?? 0}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3 rounded-2xl border bg-card p-4 shadow-sm">
        {select("type", "All types", Object.entries(TYPES).map(([v, x]) => [v, t(x.label)]))}
        {select("warehouseId", "All warehouses", lists.warehouse.map((x) => [x.id, label(x)]), { branchId: "" })}
        {select("branchId", "All branches", lists.branch.map((x) => [x.id, label(x)]), { warehouseId: "" })}
        {["dateFrom", "dateTo"].map((key) => (
          <Input
            key={key}
            type="date"
            aria-label={t(key === "dateFrom" ? "Date From" : "Date To")}
            className="w-40"
            value={filters[key]}
            onChange={(e) => update({ [key]: e.target.value })}
          />
        ))}
        <Button variant="outline" onClick={() => update(EMPTY)}>
          {t("Reset filters")}
        </Button>
      </div>

      {isError && (
        <p role="alert" className="text-sm text-destructive">
          {t("Could not load the movements.")}
        </p>
      )}

      <GenericDataTable
        title={report?.product?.name ? `${t("Movements")} - ${report.product.name}` : "Movements"}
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

export default function ProductMovements() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useI18n();

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border bg-card p-4 shadow-sm">
        <ProductSearch onSelect={(productId) => navigate(`/products/${productId}/movements`)} />
      </div>

      {id ? (
        <Report key={id} id={id} />
      ) : (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed py-20 text-muted-foreground">
          <PackageSearch className="h-9 w-9" />
          <p className="text-sm">{t("Search for a product to see its movements.")}</p>
        </div>
      )}
    </div>
  );
}