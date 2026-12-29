import { useState } from "react";
import { ArrowLeft, CalendarDays, Info } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { extractApiError } from "@/lib/axios";
import { useI18n } from "@/i18n/I18nProvider";

export function getLocalizedName(value, language) {
  if (typeof value === "string") return value;
  if (value && typeof value === "object") {
    return value[language] || value.en || value.ar || "—";
  }
  return "—";
}

export function formatNumber(value, language) {
  const number = Number(value);
  return Number.isFinite(number)
    ? new Intl.NumberFormat(language).format(number)
    : "0";
}

export function ReportError({ message, error, onRetry }) {
  const { t } = useI18n();
  const detail = error ? extractApiError(error) : "";

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
      <span>
        {t(message)}
        {detail && (
          <span className="ms-1 block text-xs opacity-80 sm:inline">
            {detail}
          </span>
        )}
      </span>
      {onRetry && (
        <Button type="button" variant="outline" size="sm" onClick={onRetry}>
          {t("Refresh")}
        </Button>
      )}
    </div>
  );
}

export function EmptyState() {
  const { t } = useI18n();
  return (
    <p className="px-4 py-8 text-center text-sm text-muted-foreground">
      {t("No report data found.")}
    </p>
  );
}

export function ReportDateFilter({ onApply, showNote = true }) {
  const { t } = useI18n();
  const [dateDraft, setDateDraft] = useState({ from: "", to: "" });
  const [dateError, setDateError] = useState(false);

  const applyFilters = (event) => {
    event.preventDefault();
    if (dateDraft.from && dateDraft.to && dateDraft.from > dateDraft.to) {
      setDateError(true);
      return;
    }

    setDateError(false);
    onApply({
      ...(dateDraft.from ? { from: dateDraft.from } : {}),
      ...(dateDraft.to ? { to: dateDraft.to } : {}),
    });
  };

  return (
    <form
      onSubmit={applyFilters}
      className="grid gap-4 rounded-2xl border bg-card p-4 shadow-sm sm:grid-cols-[1fr_1fr_auto] sm:items-end sm:p-5"
    >
      <div className="flex items-center gap-2 text-sm font-semibold sm:col-span-3">
        <CalendarDays className="h-4 w-4 text-zinc-600 dark:text-zinc-300" />
        <span>{t("Date range")}</span>
      </div>
      <label className="grid gap-2 text-xs font-semibold text-muted-foreground">
        {t("From date")}
        <Input
          type="date"
          className="h-11 bg-background text-sm font-normal text-foreground"
          value={dateDraft.from}
          onChange={(event) =>
            setDateDraft((current) => ({
              ...current,
              from: event.target.value,
            }))
          }
        />
      </label>
      <label className="grid gap-2 text-xs font-semibold text-muted-foreground">
        {t("To date")}
        <Input
          type="date"
          className="h-11 bg-background text-sm font-normal text-foreground"
          value={dateDraft.to}
          onChange={(event) =>
            setDateDraft((current) => ({
              ...current,
              to: event.target.value,
            }))
          }
        />
      </label>
      <Button type="submit" className="h-11 gap-2 sm:min-w-32">
        {t("Apply")}
      </Button>
      {dateError && (
        <p className="text-sm text-destructive sm:col-span-3">
          {t("From date must be on or before the to date.")}
        </p>
      )}
      {showNote && <p className="flex items-center gap-2 text-xs text-muted-foreground sm:col-span-3">
        <Info className="h-3.5 w-3.5 shrink-0" />
        {t("Exclude canceled, failed, and returned orders")}
      </p>}
    </form>
  );
}

export function ReportPageHeader({ title, description, icon: Icon }) {
  const navigate = useNavigate();
  const { t } = useI18n();

  return (
    <header className="flex items-start gap-4">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="mt-1 shrink-0"
        onClick={() => navigate("/reports")}
        aria-label={t("Back to reports")}
      >
        <ArrowLeft className="h-4 w-4" />
      </Button>
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-zinc-900 to-zinc-600 text-white shadow-sm shadow-black/15">
        <Icon className="h-6 w-6" />
      </div>
      <div className="min-w-0 pt-0.5">
        <p className="text-sm font-semibold text-zinc-600 dark:text-zinc-300">
          {t("Sales reports")}
        </p>
        <h1 className="text-gradient mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
          {t(title)}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          {t(description)}
        </p>
      </div>
    </header>
  );
}