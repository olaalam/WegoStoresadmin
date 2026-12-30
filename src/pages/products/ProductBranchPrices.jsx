import { useState } from "react";
import { Loader2, Save, Store, Warehouse } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useGet } from "@/hooks/useGet";
import { useMutation } from "@/hooks/useMutation";
import { useI18n } from "@/i18n/I18nProvider";

export default function ProductBranchPrices({
  productId,
  mainPrice = 0,
  variants = [],
  branchQuantity = [],
  warehouseStock = [],
}) {
  const { t, isRTL } = useI18n();
  const [selectedBranchId, setSelectedBranchId] = useState("");
  const [price, setPrice] = useState(String(mainPrice ?? 0));
  const [active, setActive] = useState(true);
  const [valuePrices, setValuePrices] = useState({});

  const { data: overridesRes, isLoading: overridesLoading } = useGet({
    key: ["product-branch-prices", productId],
    url: `/sub_admin/products/${productId}/branch-prices`,
    enabled: Boolean(productId),
  });

  const { data: branchesRes } = useGet({
    key: ["branches", "options"],
    url: "/sub_admin/branches",
    params: { page: 1, limit: 100 },
  });

  const overrides = Array.isArray(overridesRes?.data)
    ? overridesRes.data
    : overridesRes?.data?.items || overridesRes?.data?.branchPrices || [];
  const branches = branchesRes?.data?.items || branchesRes?.data?.branches || [];

  const saveMutation = useMutation({
    url: `/sub_admin/products/${productId}/branch-prices`,
    method: "put",
    invalidateKeys: [["product-branch-prices", productId]],
    successMessage: "Branch price saved successfully",
    errorMessage: "Failed to save branch price",
  });

  const loadBranch = (branchId) => {
    setSelectedBranchId(branchId);
    const existing = overrides.find(
      (o) => String(o.branchId) === String(branchId)
    );
    if (existing) {
      setPrice(String(existing.price ?? mainPrice ?? 0));
      setActive(existing.active !== undefined ? Boolean(existing.active) : true);
      const nextVals = {};
      (existing.values || []).forEach((v) => {
        nextVals[v.productValueId] = String(v.price ?? "");
      });
      setValuePrices(nextVals);
    } else {
      setPrice(String(mainPrice ?? 0));
      setActive(true);
      setValuePrices({});
    }
  };

  const handleSave = () => {
    if (!selectedBranchId) {
      toast.error(t("Please select a branch"));
      return;
    }
    const numPrice = Number(price);
    if (!Number.isFinite(numPrice) || numPrice < 0) {
      toast.error(t("Price must be 0 or more"));
      return;
    }

    const values = Object.entries(valuePrices)
      .filter(([, val]) => val !== "" && val !== undefined && val !== null)
      .map(([productValueId, val]) => ({
        productValueId,
        price: Number(val),
      }))
      .filter((v) => Number.isFinite(v.price) && v.price >= 0);

    saveMutation.mutate({
      branchId: selectedBranchId,
      price: numPrice,
      active: Boolean(active),
      ...(values.length > 0 ? { values } : {}),
    });
  };

  return (
    <div className="space-y-6">
      {/* Branch Price Override Editor */}
      <div className="space-y-4 rounded-xl border border-border/70 bg-muted/15 p-4">
        <div>
          <h3 className="text-sm font-semibold">{t("Branch Price Override")}</h3>
          <p className="text-xs text-muted-foreground">
            {t("Override the main price or disable selling this product at a specific branch.")}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label>{t("Branch")}</Label>
            <Select value={selectedBranchId} onValueChange={loadBranch}>
              <SelectTrigger className="bg-background">
                <SelectValue placeholder={t("Select branch")} />
              </SelectTrigger>
              <SelectContent>
                {branches.map((b) => (
                  <SelectItem key={b.id} value={String(b.id)}>
                    {(isRTL && b.nameAr) || b.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>{t("Branch Price")}</Label>
            <Input
              type="number"
              step="0.01"
              min={0}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="bg-background"
            />
          </div>

          <div className="flex items-end gap-3 pb-1">
            <div className="flex items-center gap-2">
              <Switch id="branch-active" checked={active} onCheckedChange={setActive} />
              <Label htmlFor="branch-active" className="cursor-pointer">{active ? t("Active") : t("Inactive")}</Label>
            </div>
            <Button
              type="button"
              size="sm"
              disabled={saveMutation.isPending || !selectedBranchId}
              onClick={handleSave}
              className="ms-auto gap-1.5"
            >
              {saveMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              {t("Save")}
            </Button>
          </div>
        </div>

        {variants.length > 0 && selectedBranchId && (
          <div className="space-y-2 border-t pt-3">
            <Label className="text-xs font-semibold">
              {t("Variation Prices (Optional)")}
            </Label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
              {variants
                .filter((v) => v.id)
                .map((v) => (
                  <div
                    key={v.id}
                    className="flex items-center justify-between gap-2 rounded-lg border bg-background px-3 py-2 flex-wrap"
                  >
                    <span className="truncate text-xs font-medium">
                      {v.name || v.sku || v.id.slice(0, 8)}
                    </span>
                    <Input
                      type="number"
                      step="0.01"
                      min={0}
                      placeholder={String(price || mainPrice || 0)}
                      value={valuePrices[v.id] ?? ""}
                      onChange={(e) =>
                        setValuePrices((prev) => ({
                          ...prev,
                          [v.id]: e.target.value,
                        }))
                      }
                      className="h-8 w-24 text-xs"
                    />
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Existing Overrides */}
        {!overridesLoading && overrides.length > 0 && (
          <div className="space-y-2 border-t pt-3">
            <Label className="text-xs font-semibold">
              {t("Current Branch Overrides")}
            </Label>
            <div className="flex flex-wrap gap-2">
              {overrides.map((o) => (
                <button
                  key={o.branchId}
                  type="button"
                  onClick={() => loadBranch(String(o.branchId))}
                  className="inline-flex items-center gap-2 rounded-lg border bg-background px-3 py-1.5 text-xs hover:bg-accent cursor-pointer"
                >
                  <span className="font-semibold">{o.branchName}</span>
                  <span className="font-mono">{o.price}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                      o.active
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {o.active ? t("Active") : t("Inactive")}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Read-only Branch & Warehouse Stock */}
      {(branchQuantity.length > 0 || warehouseStock.length > 0) && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {branchQuantity.length > 0 && (
            <div className="rounded-xl border border-border/70 p-4 space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Store className="h-4 w-4 text-primary" />
                {t("Branch Stock")}
              </div>
              <div className="space-y-1.5 text-xs">
                {branchQuantity.map((b) => (
                  <div
                    key={b.branchId}
                    className="flex items-center justify-between rounded-lg bg-muted/40 px-3 py-2 flex-wrap gap-2"
                  >
                    <span className="font-medium">{b.branchName}</span>
                    <span className="font-mono">
                      {t("Stock")}: <strong>{b.stock ?? 0}</strong> ({b.showedStock ?? 0} / {b.hideStock ?? 0})
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {warehouseStock.length > 0 && (
            <div className="rounded-xl border border-border/70 p-4 space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Warehouse className="h-4 w-4 text-primary" />
                {t("Warehouse Stock")}
              </div>
              <div className="space-y-1.5 text-xs">
                {warehouseStock.map((w) => (
                  <div
                    key={w.warehouseId}
                    className="flex items-center justify-between rounded-lg bg-muted/40 px-3 py-2 flex-wrap gap-2"
                  >
                    <span className="font-medium">{w.warehouseName}</span>
                    <span className="font-mono">
                      {t("Stock")}: <strong>{w.stock ?? 0}</strong>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
