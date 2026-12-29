import { useState } from "react";
import { Wallet } from "lucide-react";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";
import { formatNumber, ReportDateFilter, ReportPageHeader } from "./reportUtils";
import { localName, ReportTable } from "./reportParts";

export default function FinancialReport() {
  const { language, t } = useI18n();
  const [params, setParams] = useState({});
  const query = useGet({
    key: ["reports-financial", params, language],
    url: "/sub_admin/reports/financial",
    params,
  });
  const data = query.data?.data || {};
  const num = (v) => (query.data ? formatNumber(v, language) : "—");

  return (
    <div className="mx-auto max-w-screen-2xl space-y-6">
      <ReportPageHeader title="Financial report" description="Balances, revenue, expenses and returns by account" icon={Wallet} />
      <ReportDateFilter
        showNote={false}
        onApply={({ from, to }) =>
          setParams({ ...(from && { startDate: from }), ...(to && { endDate: to }) })
        }
      />
      {!query.isError && (
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            ["Total balance", data.totalBalance],
            ["Transactions", data.transactionCount],
          ].map(([label, value]) => (
            <div key={label} className="rounded-2xl border bg-card p-5 shadow-sm">
              <p className="text-xs text-muted-foreground">{t(label)}</p>
              <p className="mt-2 text-2xl font-bold tabular-nums">{num(value)}</p>
            </div>
          ))}
        </div>
      )}
      <ReportTable
        query={query}
        rows={data.accounts || []}
        rowKey="id"
        columns={[
          ["Account", (r) => localName(r, language)],
          ["Current balance", (r) => num(r.balance)],
          ["Revenue", (r) => num(r.revenue)],
          ["Expenses", (r) => num(r.expenses)],
          ["Returns", (r) => num(r.returns)],
        ]}
      />
    </div>
  );
}