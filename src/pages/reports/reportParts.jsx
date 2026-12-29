import { Button } from "@/components/ui/button";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";
import { EmptyState, ReportError } from "./reportUtils";

export const localName = (item, language) =>
  (language === "ar" && item?.nameAr) || item?.name || "—";

export function IdSelect({ label, url, value, onChange }) {
  const { language, t } = useI18n();
  const { data, isError, error, refetch } = useGet({ key: ["select", url, language], url });
  const body = data?.data ?? data;
  const options = Array.isArray(body) ? body : Object.values(body || {}).find(Array.isArray) || [];

  if (isError) return <ReportError message="Could not load the list." error={error} onRetry={refetch} />;

  return (
    <select
      aria-label={t(label)}
      className="h-10 rounded-md border border-input bg-card px-3 text-sm"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">{t(label)}</option>
      {options.map((o) => (
        <option key={o.id} value={o.id}>{localName(o, language)}</option>
      ))}
    </select>
  );
}

// columns: [heading, render(row)]
export function ReportTable({ query, rows, columns, rowKey }) {
  const { t } = useI18n();
  if (query.isError)
    return <ReportError message="Could not load this report." error={query.error} onRetry={query.refetch} />;

  return (
    <div className="overflow-x-auto rounded-2xl border bg-card shadow-sm">
      {query.isLoading ? (
        <p className="p-10 text-center text-sm text-muted-foreground">{t("Loading...")}</p>
      ) : !rows.length ? (
        <EmptyState />
      ) : (
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/40 text-xs text-muted-foreground">
            <tr>
              {columns.map(([heading]) => (
                <th key={heading} className="px-5 py-4 text-start">{t(heading)}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((row) => (
              <tr key={row[rowKey]} className="align-top">
                {columns.map(([heading, render]) => (
                  <td key={heading} className="px-5 py-4">{render(row)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export function Pager({ page, total = 0, limit = 10, onPage }) {
  const { t } = useI18n();
  const totalPages = Math.max(1, Math.ceil(total / limit));
  if (totalPages === 1 && page === 1) return null;

  return (
    <div className="flex items-center justify-end gap-3 text-sm">
      <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        {t("Previous")}
      </Button>
      <span>{t("Page {page} of {totalPages}", { page, totalPages })}</span>
      <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => onPage(page + 1)}>
        {t("Next")}
      </Button>
    </div>
  );
}