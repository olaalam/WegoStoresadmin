import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";
import { formatNumber, ReportDateFilter, ReportPageHeader } from "./reportUtils";
import { IdSelect, localName, Pager, ReportTable } from "./reportParts";

export default function ReturnsReport() {
  const { language } = useI18n();
  const [filters, setFilters] = useState({});
  const [page, setPage] = useState(1);
  const update = (next) => {
    setFilters((f) => ({ ...f, ...next }));
    setPage(1);
  };
  const params = {
    ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)),
    page,
    limit: 10,
  };
  const query = useGet({
    key: ["reports-returns", params, language],
    url: "/sub_admin/reports/returns",
    params,
  });
  const data = query.data?.data || {};
  const num = (v) => formatNumber(v, language);
  const attributes = (list = []) =>
    list
      .map((a) => {
        if (typeof a === "string") return a;
        const value = typeof a.value === "object" ? localName(a.value, language) : a.value;
        return `${localName(a, language)}: ${value}`;
      })
      .join(", ");

  return (
    <div className="mx-auto max-w-screen-2xl space-y-6">
      <ReportPageHeader title="Returns report" description="Refunds and returned products" icon={RotateCcw} />
      <ReportDateFilter showNote={false} onApply={({ from, to }) => update({ startDate: from, endDate: to })} />
      <IdSelect
        label="All branches"
        url="/sub_admin/branches/select"
        value={filters.branchId || ""}
        onChange={(branchId) => update({ branchId })}
      />
      <ReportTable
        query={query}
        rows={data.items || []}
        rowKey="id"
        columns={[
          ["Date", (r) => r.date],
          ["Order number", (r) => r.orderReference],
          ["Branch", (r) => localName(r.branch, language)],
          ["Account", (r) => localName(r.financialAccount, language)],
          [
            "Returned products",
            (r) =>
              (r.products || []).map((p, i) => (
                <p key={i}>
                  {p.name} × {num(p.quantity)} = {num(p.amount)}
                  {p.attributes?.length > 0 && ` (${attributes(p.attributes)})`}
                </p>
              )),
          ],
          ["Refund amount", (r) => num(r.amount)],
        ]}
      />
      <Pager page={page} total={data.total} limit={data.limit} onPage={setPage} />
    </div>
  );
}