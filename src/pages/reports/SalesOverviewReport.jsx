import { useState } from "react";
import {
  Banknote,
  CircleDollarSign,
  PackageCheck,
  Percent,
  RotateCcw,
  Truck,
} from "lucide-react";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";
import {
  formatNumber,
  ReportDateFilter,
  ReportError,
  ReportPageHeader,
} from "./reportUtils";

export default function SalesOverviewReport() {
  const { language, t } = useI18n();
  const [filters, setFilters] = useState({});
  const reportParams = {
    ...(filters.from ? { from: filters.from } : {}),
    ...(filters.to ? { to: filters.to } : {}),
  };

  const {
    data: salesResponse,
    isLoading,
    isError,
    error,
    refetch,
  } = useGet({
    key: ["reports-sales", filters, language],
    url: "/sub_admin/reports/sales",
    params: reportParams,
  });

  const sales = salesResponse?.data?.sales || {};
  const totalCards = [
    {
      label: "Final sales",
      amount: sales.sum_final_price,
      icon: CircleDollarSign,
      primary: true,
    },
    {
      label: "Sales before discount and tax",
      amount: sales.sum_price,
      icon: Banknote,
    },
    { label: "Total discount", amount: sales.sum_discount, icon: Percent },
    { label: "Total tax", amount: sales.sum_tax, icon: PackageCheck },
    {
      label: "Shipping fees",
      amount: sales.sum_shiping_price,
      icon: Truck,
    },
    { label: "Total refunds", amount: sales.total_refund, icon: RotateCcw },
  ];

  return (
    <div className="mx-auto max-w-screen-2xl space-y-8">
      <ReportPageHeader
        title="Overall sales"
        description="Sales overview"
        icon={CircleDollarSign}
      />
      <ReportDateFilter onApply={setFilters} />

      {isError ? (
        <ReportError
          message="Could not load this report."
          error={error}
          onRetry={refetch}
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
          {totalCards.map(({ label, amount, icon: Icon, primary }) => (
            <div
              key={label}
              className={`min-w-0 rounded-2xl border p-4 shadow-sm sm:p-5 ${
                primary
                  ? "border-zinc-700 bg-gradient-to-br from-zinc-950 via-zinc-800 to-zinc-600 text-white shadow-black/15 dark:border-zinc-500"
                  : "border-zinc-200 bg-gradient-to-br from-card via-card to-zinc-100/80 dark:border-zinc-700 dark:from-zinc-900 dark:via-zinc-900 dark:to-zinc-800/70"
              }`}
            >
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <p
                  className={`text-xs font-semibold leading-5 ${
                    primary ? "text-zinc-100" : "text-muted-foreground"
                  }`}
                >
                  {t(label)}
                </p>
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                    primary
                      ? "bg-white/15 text-white"
                      : "bg-gradient-to-br from-zinc-100 to-zinc-200 text-zinc-700 dark:from-zinc-700 dark:to-zinc-800 dark:text-zinc-200"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p
                className={`mt-4 break-words text-2xl font-bold tracking-tight tabular-nums ${
                  primary ? "text-white" : "text-foreground"
                }`}
              >
                {isLoading ? "—" : formatNumber(amount, language)}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
