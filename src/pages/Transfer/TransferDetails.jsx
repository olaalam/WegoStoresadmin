import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  FileText,
  Hash,
  Package,
  Store,
  Warehouse,
} from "lucide-react";
import LoadingSpinner from "@/components/LoadingSpinner";
import { Button } from "@/components/ui/button";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";
import {
  API_URL,
  getStatusBadgeClass,
  serialText,
  useLocations,
} from "./transferUtils";

function LocationCard({ title, type, name, t }) {
  const isWarehouse = type === "warehouse";
  const Icon = isWarehouse ? Warehouse : Store;

  return (
    <div className="flex flex-1 items-center gap-3.5 rounded-xl border bg-muted/30 p-4">
      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
          isWarehouse
            ? "border-blue-200 bg-blue-50 text-blue-600 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-400"
            : "border-violet-200 bg-violet-50 text-violet-600 dark:border-violet-900/50 dark:bg-violet-950/40 dark:text-violet-400"
        }`}
      >
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {t(title)}
        </p>
        <p className="truncate text-base font-bold text-foreground">{name}</p>
        <p className="text-xs text-muted-foreground">
          {t(isWarehouse ? "Warehouse" : "Branch")}
        </p>
      </div>
    </div>
  );
}

export default function TransferDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, isRTL } = useI18n();
  const { nameOf } = useLocations();
  const { data, isLoading, isError } = useGet({
    key: ["transfers", id],
    url: `${API_URL}/${id}`,
  });
  const transfer = data?.data?.item ?? data?.data;

  if (isLoading) {
    return (
      <div className="flex h-72 items-center justify-center">
        <LoadingSpinner className="h-7 w-7 text-primary" />
      </div>
    );
  }

  if (isError || !transfer) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border bg-card p-8 text-center shadow-sm">
        <Package className="mx-auto mb-3 h-10 w-10 text-muted-foreground/50" />
        <p className="text-sm font-medium text-foreground">
          {t("Could not load this transfer. Go back and try again.")}
        </p>
        <Button
          variant="outline"
          className="mt-4 gap-2"
          onClick={() => navigate("/transfers")}
        >
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
          {t("Back")}
        </Button>
      </div>
    );
  }

  const label = (item) => (isRTL && item?.nameAr) || item?.name;
  const lines = transfer.lines ?? [];
  const totalQuantity = lines.reduce(
    (sum, line) => sum + Number(line.quantity ?? 0),
    0
  );

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          variant="outline"
          size="sm"
          className="gap-2 rounded-lg"
          onClick={() => navigate("/transfers")}
        >
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
          {t("Back")}
        </Button>

        <span
          className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold capitalize ${getStatusBadgeClass(
            transfer.status
          )}`}
        >
          {t(transfer.status)}
        </span>
      </div>

      {/* Overview Card */}
      <section className="space-y-5 rounded-2xl border bg-card p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b pb-4">
          <div className="space-y-1">
            <h1 className="text-xl font-bold tracking-tight">
              {t("Transfer Details")}
            </h1>
            <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
              {transfer.id && (
                <span className="inline-flex items-center gap-1 font-mono" dir="ltr">
                  <Hash className="h-3.5 w-3.5" />
                  {transfer.id}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Calendar className="h-3.5 w-3.5" />
                {new Date(transfer.createdAt).toLocaleString(document.documentElement.lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-xl border bg-muted/40 px-4 py-2 text-center">
              <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                {t("Products")}
              </p>
              <p className="text-lg font-bold tabular-nums">{lines.length}</p>
            </div>
            <div className="rounded-xl border bg-primary/5 px-4 py-2 text-center">
              <p className="text-[11px] font-medium uppercase tracking-wide text-primary/80">
                {t("Total Qty")}
              </p>
              <p className="text-lg font-bold text-primary tabular-nums">
                {totalQuantity}
              </p>
            </div>
          </div>
        </div>

        {/* Route Visualization */}
        <div className="flex flex-col items-stretch gap-3 md:flex-row md:items-center">
          <LocationCard
            title="From"
            type={transfer.fromType}
            name={
              transfer.fromName ?? nameOf(transfer.fromType, transfer.fromId)
            }
            t={t}
          />
          <div className="flex shrink-0 items-center justify-center self-center rounded-full border bg-background p-2 shadow-sm">
            <ArrowRight className="h-4 w-4 text-primary rotate-90 md:rotate-0 md:rtl:rotate-180" />
          </div>
          <LocationCard
            title="To"
            type={transfer.toType}
            name={transfer.toName ?? nameOf(transfer.toType, transfer.toId)}
            t={t}
          />
        </div>

        {/* Reason */}
        {transfer.reason && (
          <div className="flex items-start gap-3 rounded-xl border bg-muted/20 p-4">
            <FileText className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
            <div className="space-y-0.5 text-sm">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {t("Reason")}
              </p>
              <p className="text-foreground">{transfer.reason}</p>
            </div>
          </div>
        )}
      </section>

      {/* Line Items */}
      <section className="overflow-hidden rounded-2xl border bg-card shadow-sm">
        <div className="flex items-center justify-between border-b bg-muted/30 px-6 py-3.5 flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <Package className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-semibold">{t("Products")}</h2>
          </div>
          <span className="text-xs font-medium text-muted-foreground tabular-nums">
            {lines.length} {t(lines.length === 1 ? "item" : "items")}
          </span>
        </div>

        <div className="divide-y">
          {lines.map((line, index) => {
            const attributesText = (line.attributes ?? [])
              .map((a) => `${label(a)}: ${label(a.value)}`)
              .join(" / ");

            return (
              <div
                key={index}
                className="space-y-3 px-6 py-4 transition-colors hover:bg-muted/20"
              >
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div className="min-w-0 space-y-1">
                    <p className="text-sm font-semibold text-foreground">
                      {line.productName ?? line.name}
                    </p>
                    {attributesText && (
                      <p className="text-xs text-muted-foreground">
                        {attributesText}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 rounded-lg border bg-background px-3 py-1 text-base font-bold tabular-nums shadow-xs">
                    {line.quantity}
                  </span>
                </div>

                {line.serials?.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                      {t("Serials")} ({line.serials.length})
                    </p>
                    <div className="flex flex-wrap gap-1.5" dir="ltr">
                      {line.serials.map(serialText).map((serial) => (
                        <span
                          key={serial}
                          className="rounded-md border bg-muted/50 px-2 py-0.5 font-mono text-xs text-foreground"
                        >
                          {serial}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}