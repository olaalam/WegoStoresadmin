import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/i18n/I18nProvider";
import { cn } from "@/lib/utils";
import { difference, getAdjustment, getChoices } from "./stockingUtils";

const LABELS = {
  none: "None",
  purchase: "Purchase",
  waste: "Waste",
  edit: "Edit",
};

function Serials({ row, onChange }) {
  const { t } = useI18n();
  const [input, setInput] = useState("");
  const all = [...new Set([...row.systemSerials, ...row.countedSerials])];

  const add = () => {
    const serial = input.trim();
    if (serial && !row.countedSerials.includes(serial)) {
      onChange({ countedSerials: [...row.countedSerials, serial] });
    }
    setInput("");
  };

  return (
    <div className="space-y-2">
      <div className="flex max-h-32 flex-wrap gap-2 overflow-y-auto">
        {all.map((serial) => (
          <label
            key={serial}
            className="flex cursor-pointer items-center gap-1.5 rounded-md border px-2 py-1 font-mono text-xs has-[:checked]:bg-muted"
          >
            <input
              type="checkbox"
              checked={row.countedSerials.includes(serial)}
              onChange={(e) =>
                onChange({
                  countedSerials: e.target.checked
                    ? [...row.countedSerials, serial]
                    : row.countedSerials.filter((s) => s !== serial),
                })
              }
            />
            {serial}
          </label>
        ))}
      </div>
      <div className="flex gap-2 sm:max-w-sm">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && add()}
          placeholder={t("Scan or type a new serial")}
        />
        <Button type="button" variant="outline" onClick={add}>
          {t("Add")}
        </Button>
      </div>
    </div>
  );
}

export default function StockingLine({ row, error, onChange }) {
  const { t, isRTL } = useI18n();
  const diff = difference(row);
  const adjustment = getAdjustment(row);
  const label = (item) => (isRTL && item?.nameAr) || item?.name;

  return (
    <div
      className={cn(
        "space-y-3 rounded-xl border p-3",
        error && "border-destructive"
      )}
    >
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-[180px] flex-1">
          <p className="font-semibold">{row.name}</p>
          <p className="text-xs text-muted-foreground">
            {(row.attributes ?? [])
              .map((a) => `${label(a)}: ${label(a.value)}`)
              .join(" / ")}
          </p>
        </div>
        <span className="text-sm text-muted-foreground">
          {t("System")}: <b className="text-foreground">{row.systemQty}</b>
        </span>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          {t("Counted")}:
          <Input
            type="number"
            min="0"
            step="any"
            className="w-24"
            readOnly={row.hasSerial}
            value={row.hasSerial ? row.countedSerials.length : row.counted}
            onChange={(e) => onChange({ counted: e.target.value })}
          />
        </label>
        <span
          className={cn(
            "w-16 rounded-lg bg-muted px-2 py-1 text-center text-sm font-bold tabular-nums",
            diff > 0 && "bg-emerald-500/10 text-emerald-600",
            diff < 0 && "bg-red-500/10 text-red-600"
          )}
          dir="ltr"
        >
          {diff > 0 ? `+${diff}` : diff}
        </span>
      </div>

      {row.hasSerial && <Serials row={row} onChange={onChange} />}

      {diff !== 0 && (
        <div className="flex flex-col gap-2 sm:flex-row">
          <select
            aria-label={t("Adjustment")}
            value={adjustment}
            onChange={(e) => onChange({ adjustment: e.target.value })}
            className="h-10 rounded-md border border-input bg-background px-3 text-sm"
          >
            {getChoices(diff).map((choice) => (
              <option key={choice} value={choice}>
                {t(LABELS[choice])}
              </option>
            ))}
          </select>
          {adjustment === "purchase" && (
            <Input
              type="number"
              min="0"
              step="any"
              value={row.cost}
              onChange={(e) => onChange({ cost: e.target.value })}
              placeholder={t("Unit cost")}
              className="sm:w-32"
            />
          )}
          <Input
            value={row.note}
            onChange={(e) => onChange({ note: e.target.value })}
            placeholder={t("Note (required)")}
            className="flex-1"
          />
        </div>
      )}

      {error && <p className="text-xs text-destructive">{t(error)}</p>}
    </div>
  );
}