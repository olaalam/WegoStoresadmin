import { useState } from "react";
import { Package } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";
import { formatNumber, ReportDateFilter, ReportPageHeader } from "./reportUtils";
import { IdSelect, localName, Pager, ReportTable } from "./reportParts";

export default function PosProductReport() {
  const { language, t } = useI18n();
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
    key: ["reports-pos-products", params, language],
    url: "/sub_admin/reports/products",
    params,
  });
  const data = query.data?.data || {};
  const num = (v) => formatNumber(v, language);

  return (
    <div className="mx-auto max-w-screen-2xl space-y-6">
      <ReportPageHeader title="POS product report" description="Products sold on POS orders, minus returns" icon={Package} />
      <ReportDateFilter showNote={false} onApply={({ from, to }) => update({ from, to })} />
      <div className="flex flex-wrap gap-3">
        <Input
          className="h-10 w-64"
          placeholder={t("Search product or category")}
          onChange={(e) => update({ search: e.target.value.trim() })}
        />
        <IdSelect
          label="All categories"
          url="/sub_admin/categories/select"
          value={filters.categoryId || ""}
          onChange={(categoryId) => update({ categoryId })}
        />
      </div>
      <ReportTable
        query={query}
        rows={data.items || []}
        rowKey="productId"
        columns={[
          ["Product", (r) => localName(r, language)],
          ["Category", (r) => localName(r.category, language)],
          ["Quantity sold", (r) => num(r.soldCount)],
          ["Total sales", (r) => num(r.totalPrice)],
          ["Average price", (r) => num(r.averagePrice)],
        ]}
      />
      <Pager page={page} total={data.total} limit={data.limit} onPage={setPage} />
    </div>
  );
}