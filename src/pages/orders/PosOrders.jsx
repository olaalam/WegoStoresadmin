import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const SELECTS = [
  ["pointOfSaleId", "All points of sale", "points-of-sale"],
  ["cashierId", "All cashiers", "cashiers"],
  ["shiftId", "All shifts", "cashier-shifts"], // here shiftId means the worked shift
  ["branchId", "All branches", "branches"],
  ["paymentMethodId", "All payment methods", "payment_methods"],
];

const money = (v) => `${Number(v || 0).toFixed(2)} EGP`;
const field =
  "h-10 w-full min-w-0 cursor-pointer rounded-xl border border-input bg-card px-3 text-sm";

function FilterSelect({ label, resource, value, onChange }) {
  const { language, t } = useI18n();
  const { data } = useGet({
    key: ["select", resource, language],
    url: `/sub_admin/${resource}/select`,
  });
  const body = data?.data;
  const options = Array.isArray(body) ? body : Object.values(body || {}).find(Array.isArray) || [];

  return (
    <select className={field} aria-label={t(label)} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{t(label)}</option>
      {options.map((o) => (
        <option key={o.id} value={o.id}>
          {(language === "ar" && o.nameAr) || o.name}
        </option>
      ))}
    </select>
  );
}

export default function PosOrders() {
  const { language, t } = useI18n();
  const navigate = useNavigate();
  const [filters, setFilters] = useState({});
  const [page, setPage] = useState(1);

  const setFilter = (key, value) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  };

  const params = Object.fromEntries(
    Object.entries(filters)
      .filter(([, v]) => v)
      .map(([k, v]) => [k, k.endsWith("Time") ? new Date(v).toISOString() : v])
  );

  const list = useGet({
    key: ["orders", "pos", language, page, params],
    url: "/sub_admin/orders/pos",
    params: { ...params, page, limit: 10 },
  });
  const stats = useGet({
    key: ["orders", "stats", params],
    url: "/sub_admin/orders/stats",
    params,
  });

  const { orders = [], total = 0, limit = 10 } = list.data?.data || {};
  const totals = stats.data?.data || {};
  const totalPages = Math.max(1, Math.ceil(total / limit));

  const columns = [
    ["Order ID", (o) => `#${o.order_number}`],
    ["Date", (o) => new Date(o.createdAt).toLocaleString(language)],
    ["Branch", (o) => o.branchName],
    ["Point of Sale", (o) => o.pointOfSaleName],
    ["Cashier", (o) => o.cashierName],
    ["Payment Method", (o) => o.payment_method_details?.name || o.payment_method],
    ["Payment Status", (o) => o.paymentStatus && t(o.paymentStatus)],
    ["Subtotal", (o) => money(o.price)],
    ["Discount", (o) => money(o.discount)],
    ["Tax", (o) => money(o.tax)],
    ["Total", (o) => money(o.final_price)],
    ["Paid", (o) => money(o.paidAmount)],
    ["Due", (o) => money(o.dueAmount)],
    ["Status", (o) => t(o.status)],
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">{t("POS Orders")}</h1>

      <div className="grid grid-cols-1 items-end gap-3 rounded-2xl border border-border/80 bg-card p-4 shadow-xs sm:grid-cols-2 xl:grid-cols-4">
        <Input
          placeholder={t("Search order number")}
          aria-label={t("Search order number")}
          onChange={(e) => setFilter("search", e.target.value.trim())}
        />
        {SELECTS.map(([key, label, resource]) => (
          <FilterSelect
            key={key}
            label={label}
            resource={resource}
            value={filters[key] || ""}
            onChange={(v) => setFilter(key, v)}
          />
        ))}
        {["startTime", "endTime"].map((key) => (
          <label key={key} className="space-y-1 text-xs font-medium text-muted-foreground">
            <span>{t(key === "startTime" ? "From" : "To")}</span>
            <input
              type="datetime-local"
              className={`${field} text-foreground`}
              onChange={(e) => setFilter(key, e.target.value)}
            />
          </label>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
        {[
          ["Total Sales", "totalSales"],
          ["Total Paid", "totalPaid"],
          ["Total Orders", "totalOrders"],
          ["Total Discount", "totalDiscount"],
          ["Total Tax", "totalTax"],
        ].map(([label, key]) => (
          <div key={key} className="rounded-2xl border border-border/80 bg-card p-5 shadow-xs">
            <p className="text-sm text-muted-foreground">{t(label)}</p>
            <p className="mt-2 text-2xl font-bold tracking-tight tabular-nums">
              {totals[key] == null ? "—" : key === "totalOrders" ? totals[key] : money(totals[key])}
            </p>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border/80 bg-card shadow-xs">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/40">
              {columns.map(([label]) => (
                <th key={label} className="whitespace-nowrap px-4 py-3 text-start text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t(label)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr
                key={o.id}
                className="cursor-pointer border-b hover:bg-muted/40"
                onClick={() => navigate(`/orders/${o.id}`)}
              >
                {columns.map(([label, render]) => (
                  <td key={label} className="whitespace-nowrap px-4 py-3.5">
                    {label === "Order ID" ? (
                      <button type="button" className="cursor-pointer font-semibold text-primary hover:underline">
                        {render(o)}
                      </button>
                    ) : (
                      render(o) || "—"
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {!orders.length && (
          <p className="p-8 text-center text-sm text-muted-foreground">
            {t(list.isLoading ? "Loading..." : list.isError ? "Could not load orders." : "No orders found.")}
          </p>
        )}
      </div>

      <div className="flex items-center justify-end gap-2 text-xs">
        <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
          {t("Previous")}
        </Button>
        <span>{page} / {totalPages}</span>
        <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
          {t("Next")}
        </Button>
      </div>
    </div>
  );
}