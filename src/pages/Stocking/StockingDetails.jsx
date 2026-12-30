import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import LoadingSpinner from "@/components/LoadingSpinner";
import { Button } from "@/components/ui/button";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";

const card = "rounded-2xl border border-border/80 bg-card shadow-xs";

const signed = (value) => (value > 0 ? `+${value}` : String(value ?? 0));

const diffColor = (value) =>
  value > 0
    ? "text-emerald-700 dark:text-emerald-400"
    : value < 0
      ? "text-red-700 dark:text-red-400"
      : "text-muted-foreground";

export default function StockingDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, language } = useI18n();
  const { data, isLoading, isError } = useGet({
    key: ["stocking", id, language],
    url: `/sub_admin/stocking/${id}`,
  });
  const record = data?.data?.item ?? data?.data;

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <LoadingSpinner className="h-6 w-6 text-primary" />
      </div>
    );
  }

  if (isError || !record) {
    return (
      <p className="p-6 text-center text-sm text-muted-foreground">
        {t("Could not load this record. Go back and try again.")}
      </p>
    );
  }

  const lines = record.lines ?? [];
  const sumOf = (keep) =>
    lines.reduce((sum, l) => (keep(l.difference) ? sum + l.difference : sum), 0);
  const surplus = sumOf((d) => d > 0);
  const shortage = sumOf((d) => d < 0);

  const info = [
    ["Branch", record.branch],
    ["Warehouse", record.warehouse],
    ["Supplier", record.supplier],
    ["Purchase invoice", record.purchase],
  ].filter(([, value]) => value);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" onClick={() => navigate("/stocking")}>
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
          {t("Back")}
        </Button>
        <h1 className="text-2xl font-bold tracking-tight">
          {record.warehouse || record.branch || t("Stocking")}
        </h1>
        <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold">
          {t(record.type === "full" ? "Full" : "Partial")}
        </span>
        <span className="text-sm text-muted-foreground">
          {new Date(record.createdAt).toLocaleString(document.documentElement.lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", {
            dateStyle: "medium",
            timeStyle: "short",
          })}
        </span>
      </div>

      {info.length > 0 && (
        <dl className={`${card} grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4`}>
          {info.map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs text-muted-foreground">{t(label)}</dt>
              <dd className="mt-1 font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          ["Counted items", lines.length, ""],
          ["Surplus", signed(surplus), diffColor(surplus)],
          ["Shortage", signed(shortage), diffColor(shortage)],
        ].map(([label, value, color]) => (
          <div key={label} className={`${card} p-5`}>
            <p className="text-sm text-muted-foreground">{t(label)}</p>
            <p className={`mt-2 text-2xl font-bold tabular-nums ${color}`}>
              <bdi dir="ltr">{value}</bdi>
            </p>
          </div>
        ))}
      </div>

      <section className={`${card} overflow-x-auto`}>
        <table className="w-full min-w-[960px] text-sm">
          <thead className="bg-muted/60 text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              {["Product", "System Qty", "Counted Qty", "Difference", "Adjustment", "Unit cost", "Serials", "Note", "Record"].map(
                (title) => (
                  <th key={title} className="whitespace-nowrap px-4 py-3 text-start">
                    {t(title)}
                  </th>
                )
              )}
            </tr>
          </thead>
          <tbody>
            {lines.map((line) => (
              <tr key={line.id} className="border-t align-top">
                <td className="px-4 py-3.5">
                  <p className="font-semibold">{line.product}</p>
                  {line.productValue && (
                    <p className="text-xs text-muted-foreground">{line.productValue}</p>
                  )}
                </td>
                <td className="px-4 py-3.5 tabular-nums">{line.systemQty}</td>
                <td className="px-4 py-3.5 tabular-nums">{line.countedQty}</td>
                <td className={`px-4 py-3.5 font-bold tabular-nums ${diffColor(line.difference)}`}>
                  <bdi dir="ltr">{signed(line.difference)}</bdi>
                </td>
                <td className="px-4 py-3.5 capitalize">{t(line.adjustment)}</td>
                <td className="whitespace-nowrap px-4 py-3.5 tabular-nums">
                  {line.cost != null ? `${Number(line.cost).toFixed(2)} EGP` : "-"}
                </td>
                <td className="px-4 py-3.5">
                  {line.serials?.length ? (
                    <div className="flex flex-wrap gap-1">
                      {line.serials.map((serial) => (
                        <span key={serial} className="whitespace-nowrap rounded-md bg-muted px-2 py-0.5 font-mono text-xs">
                          {serial}
                        </span>
                      ))}
                    </div>
                  ) : (
                    "-"
                  )}
                </td>
                <td className="px-4 py-3.5">{line.note || "-"}</td>
                <td className="px-4 py-3.5">
                  {line.purchase ? (
                    <>
                      <p>{t("Purchase")}</p>
                      <p className="text-xs text-muted-foreground">{line.purchase}</p>
                    </>
                  ) : line.wastedProduct ? (
                    <>
                      <p>{t("Waste")}</p>
                      <p className="text-xs text-muted-foreground">{line.wastedProduct}</p>
                    </>
                  ) : (
                    "-"
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
