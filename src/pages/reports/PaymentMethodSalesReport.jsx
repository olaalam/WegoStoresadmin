import { useState } from "react";
import { CreditCard } from "lucide-react";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";
import {
  EmptyState,
  formatNumber,
  getLocalizedName,
  ReportDateFilter,
  ReportError,
  ReportPageHeader,
} from "./reportUtils";

export default function PaymentMethodSalesReport() {
  const { language, t } = useI18n();
  const [filters, setFilters] = useState({});
  const reportParams = {
    ...(filters.from ? { from: filters.from } : {}),
    ...(filters.to ? { to: filters.to } : {}),
  };

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
  } = useGet({
    key: ["reports-payment-method-sales", filters, language],
    url: "/sub_admin/reports/payment_method_sales",
    params: reportParams,
  });

  const paymentSales =
    data?.data?.payment_method_sales || [];

  return (
    <div className="mx-auto max-w-screen-2xl space-y-8">
      <ReportPageHeader
        title="Sales by payment method"
        description="Payment method sales description"
        icon={CreditCard}
      />
      <ReportDateFilter onApply={setFilters} />

      {isError ? (
        <ReportError
          message="Could not load this report."
          error={error}
          onRetry={refetch}
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border bg-card p-3 shadow-sm sm:p-4">
          {isLoading ? (
            <p className="px-4 py-10 text-center text-sm text-muted-foreground">
              {t("Loading...")}
            </p>
          ) : paymentSales.length === 0 ? (
            <EmptyState />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {paymentSales.map((item, index) => (
                <div
                  key={`${item.payment_method_name || "payment"}-${index}`}
                  className="flex min-w-0 items-center gap-3 rounded-xl border bg-muted/20 p-4"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-zinc-200 to-zinc-100 text-zinc-700 dark:from-zinc-700 dark:to-zinc-800 dark:text-zinc-200">
                    <CreditCard className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {getLocalizedName(
                        item.payment_method_name,
                        language
                      )}
                    </p>
                    <p className="mt-1 text-lg font-bold tabular-nums">
                      {formatNumber(item.sum_final_price, language)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
