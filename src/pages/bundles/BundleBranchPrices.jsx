import { useState } from "react";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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

export default function BundleBranchPrices({ bundleId, mainPrice = 0 }) {
  const { t, isRTL } = useI18n();
  const [selectedBranchId, setSelectedBranchId] = useState("");
  const [price, setPrice] = useState(String(mainPrice ?? 0));
  const [active, setActive] = useState(true);

  const { data: overridesRes, isLoading } = useGet({
    key: ["bundle-branch-prices", bundleId],
    url: `/sub_admin/bundles/${bundleId}/branch-prices`,
    enabled: Boolean(bundleId),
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
    url: `/sub_admin/bundles/${bundleId}/branch-prices`,
    method: "put",
    invalidateKeys: [["bundle-branch-prices", bundleId]],
    successMessage: "Bundle branch price saved",
    errorMessage: "Failed to save bundle branch price",
  });

  const loadBranch = (branchId) => {
    setSelectedBranchId(branchId);
    const existing = overrides.find(
      (o) => String(o.branchId) === String(branchId)
    );
    if (existing) {
      setPrice(String(existing.price ?? mainPrice ?? 0));
      setActive(existing.active !== undefined ? Boolean(existing.active) : true);
    } else {
      setPrice(String(mainPrice ?? 0));
      setActive(true);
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

    saveMutation.mutate({
      branchId: selectedBranchId,
      price: numPrice,
      active: Boolean(active),
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("POS Branch Prices")}</CardTitle>
        <CardDescription>
          {t("Override bundle price or availability per branch on the POS.")}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label>{t("Branch")}</Label>
            <Select value={selectedBranchId} onValueChange={loadBranch}>
              <SelectTrigger>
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
            />
          </div>

          <div className="flex items-end gap-3 pb-1">
            <div className="flex items-center gap-2">
              <Switch checked={active} onCheckedChange={setActive} />
              <Label>{active ? t("Active") : t("Inactive")}</Label>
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

        {!isLoading && overrides.length > 0 && (
          <div className="flex flex-wrap gap-2 border-t pt-3">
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
        )}
      </CardContent>
    </Card>
  );
}
