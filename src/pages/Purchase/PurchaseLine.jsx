import { useState } from "react";
import { Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/i18n/I18nProvider";
import { cn } from "@/lib/utils";
import { lineQty, money, netCost } from "./purchaseUtils";

export default function PurchaseLine({ line, error, onChange, onRemove }) {
  const { t, isRTL } = useI18n();
  const [serial, setSerial] = useState("");
  const label = (x) => (isRTL && x?.nameAr) || x?.name;

  const addSerial = () => {
    const value = serial.trim();
    if (value && !line.serials.includes(value)) onChange({ serials: [...line.serials, value] });
    setSerial("");
  };

  const field = (title, key, type = "number") => (
    <label className="space-y-1 text-xs text-muted-foreground">
      {t(title)}
      <Input
        type={type}
        min="0"
        step="any"
        readOnly={key === "quantity" && line.hasSerial}
        value={key === "quantity" && line.hasSerial ? line.serials.length : line[key]}
        onChange={(e) => onChange({ [key]: e.target.value })}
      />
    </label>
  );

  return (
    <div className={cn("space-y-3 rounded-xl border p-4", error && "border-destructive")}>
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <p className="font-semibold">{line.name}</p>
          <p className="text-xs text-muted-foreground">
            {(line.attributes ?? []).map((a) => `${label(a)}: ${label(a.value)}`).join(" / ")}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-end">
            <p className="font-bold tabular-nums">{money(netCost(line) * lineQty(line))}</p>
            <p className="text-xs text-muted-foreground">{t("Net cost")}: {money(netCost(line))}</p>
          </div>
          <Button type="button" variant="ghost" size="icon" aria-label={t("Remove")} onClick={onRemove}>
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {field("Quantity", "quantity")}
        {field("Unit Cost", "cost")}
        {field("Discount / unit", "discount")}
        {field("Tax / unit", "tax")}
        {field("Expiry Date", "expiryDate", "date")}
      </div>

      {line.hasSerial && (
        <div className="space-y-2">
          <Input
            className="sm:max-w-sm"
            value={serial}
            onChange={(e) => setSerial(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addSerial()}
            onBlur={addSerial}
            placeholder={t("Scan or type a serial, then press Enter")}
          />
          <div className="flex flex-wrap gap-1">
            {line.serials.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onChange({ serials: line.serials.filter((x) => x !== s) })}
                className="flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 font-mono text-xs"
              >
                {s}
                <X className="h-3 w-3" />
              </button>
            ))}
          </div>
        </div>
      )}
      {error && <p className="text-xs text-destructive">{t(error)}</p>}
    </div>
  );
}