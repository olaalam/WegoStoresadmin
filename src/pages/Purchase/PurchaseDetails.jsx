import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import LoadingSpinner from "@/components/LoadingSpinner";
import { Button } from "@/components/ui/button";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";
import { useLocations } from "../Transfer/transferUtils";
import { API_URL, PAYMENT_TYPES, dateOnly, money, paidOf } from "./purchaseUtils";

export default function PurchaseDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useI18n();
  const { nameOf } = useLocations();
  const { data, isLoading } = useGet({ key: ["purchases", id], url: `${API_URL}/${id}` });
  const p = data?.data?.item ?? data?.data;

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <LoadingSpinner className="h-6 w-6 text-primary" />
      </div>
    );
  }
  if (!p) return <p className="p-6 text-center text-sm">{t("Could not load this record. Go back and try again.")}</p>;

  const rows = [
    ["Items Total", p.itemsTotal],
    ["General Discount", p.generalDiscount],
    ["General Tax", p.generalTaxAmount],
    ["Shipping", p.shippingCost],
    ["Grand Total", p.grandTotal],
    ["Paid", paidOf(p)],
  ];

  return (
    <div className="space-y-4">
      <Button variant="outline" onClick={() => navigate("/purchases")}>
        <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
        {t("Back")}
      </Button>
      <section className="rounded-2xl border bg-card p-5 shadow-sm">
        <h1 className="text-xl font-bold">{t("Purchase")} {p.reference}</h1>
        <p className="text-sm text-muted-foreground">
          {p.supplierName ?? p.supplier?.name} ·{" "}
          {p.warehouseId ? nameOf("warehouse", p.warehouseId) : nameOf("branch", p.branchId)} ·{" "}
          {dateOnly(p.createdAt)} · {t(PAYMENT_TYPES[p.paymentType] ?? "-")}
        </p>
        {p.note && <p className="mt-2 text-sm">{p.note}</p>}
        {p.receiptImage && (
          <a href={p.receiptImage} target="_blank" rel="noreferrer" className="text-sm underline">{t("Receipt Image")}</a>
        )}
      </section>

      <section className="overflow-x-auto rounded-2xl border bg-card shadow-sm">
        <table className="w-full min-w-[720px] text-start text-sm">
          <thead className="bg-muted/60 text-xs uppercase text-muted-foreground">
            <tr>
              {["Product", "Quantity", "Unit Cost", "Discount", "Tax", "Subtotal"].map((h) => (
                <th key={h} className="px-4 py-3 text-start">{t(h)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(p.lines ?? []).map((l, i) => (
              <tr key={i} className="border-t">
                <td className="px-4 py-3">
                  <b>{l.productName ?? l.name}</b>
                  <p className="text-xs text-muted-foreground">
                    {(l.attributes ?? []).map((a) => `${a.name}: ${a.value?.name}`).join(" / ")}
                    {l.serials?.length ? ` · ${l.serials.join(", ")}` : ""}
                  </p>
                </td>
                <td className="px-4 py-3">{l.quantity}</td>
                <td className="px-4 py-3">{money(l.cost)}</td>
                <td className="px-4 py-3">{money(l.discount)}</td>
                <td className="px-4 py-3">{money(l.tax)}</td>
                <td className="px-4 py-3 font-bold">{money(l.subtotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="ms-auto max-w-sm space-y-1 rounded-2xl border bg-card p-5 text-sm shadow-sm">
        {rows.map(([title, value]) => (
          <div key={title} className="flex justify-between flex-wrap gap-2">
            <span className="text-muted-foreground">{t(title)}</span>
            <b className="tabular-nums">{money(value)}</b>
          </div>
        ))}
      </section>
    </div>
  );
}