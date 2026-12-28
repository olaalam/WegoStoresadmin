import { useMemo, useState } from "react";
import { AlertTriangle, Clock, Loader2, PackageX, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";

const TABS = [
  { key: "low_stock", label: "Low Stock", icon: AlertTriangle },
  { key: "expiry_warning", label: "Expiring Soon", icon: Clock },
  { key: "expired", label: "Expired", icon: PackageX },
];

export default function InventoryAlerts() {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState("low_stock");

  const { data, isLoading, isFetching, refetch } = useGet({
    key: ["inventory-alerts"],
    url: "/sub_admin/alerts/inventory",
  });

  const payload = data?.data || {};
  const lowStock = useMemo(
    () => (Array.isArray(payload.lowStock) ? payload.lowStock : []),
    [payload.lowStock]
  );
  const expiryAlerts = useMemo(
    () => (Array.isArray(payload.expiryAlerts) ? payload.expiryAlerts : []),
    [payload.expiryAlerts]
  );

  const listsByTab = useMemo(
    () => ({
      low_stock: lowStock,
      expiry_warning: expiryAlerts.filter((item) => item.status !== "expired"),
      expired: expiryAlerts.filter((item) => item.status === "expired"),
    }),
    [lowStock, expiryAlerts]
  );

  const list = listsByTab[activeTab] || [];

  return (
    <Card className="mx-auto max-w-6xl rounded-2xl border-border/70 shadow-lg">
      <CardHeader className="flex flex-col gap-4 border-b border-border/50 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="text-gradient text-2xl font-bold">
            {t("Inventory Alerts")}
          </CardTitle>
          <CardDescription>
            {t("Live snapshot of low-stock, expiring, and expired inventory across branches and warehouses.")}
          </CardDescription>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          disabled={isFetching}
          className="gap-1.5"
        >
          <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
          {t("Refresh")}
        </Button>
      </CardHeader>

      <CardContent className="space-y-5 pt-6">
        <div className="flex flex-wrap gap-2">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const count = listsByTab[tab.key]?.length ?? 0;
            return (
              <Button
                key={tab.key}
                type="button"
                variant={activeTab === tab.key ? "default" : "outline"}
                size="sm"
                onClick={() => setActiveTab(tab.key)}
                className="gap-2"
              >
                <Icon className="h-4 w-4" />
                {t(tab.label)}
                <span className="rounded-full bg-background/20 px-2 py-0.5 text-xs font-mono">
                  {count}
                </span>
              </Button>
            );
          })}
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" />
            {t("Loading inventory alerts...")}
          </div>
        ) : list.length === 0 ? (
          <div className="rounded-xl border border-dashed py-12 text-center text-sm text-muted-foreground">
            {t("No alerts in this category.")}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 text-xs">
                <tr>
                  <th className="px-4 py-3 text-start">{t("Product")}</th>
                  <th className="px-4 py-3 text-start">{t("Location")}</th>
                  <th className="px-4 py-3 text-start">{t("Stock")}</th>
                  {activeTab === "low_stock" ? (
                    <th className="px-4 py-3 text-start">{t("Alert Level")}</th>
                  ) : (
                    <>
                      <th className="px-4 py-3 text-start">{t("Affected Qty")}</th>
                      <th className="px-4 py-3 text-start">{t("Expiry Date")}</th>
                      <th className="px-4 py-3 text-start">{t("Purchase Ref")}</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y">
                {list.map((item, idx) => (
                  <tr
                    key={
                      item.purchaseLineId ||
                      `${item.productId}-${item.locationId}-${idx}`
                    }
                  >
                    <td className="px-4 py-3 font-medium">
                      {item.productName || item.productId || "—"}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {item.locationName || "—"}
                      {item.locationType ? ` (${item.locationType})` : ""}
                    </td>
                    <td className="px-4 py-3 font-mono font-semibold">
                      {item.currentStock ?? item.stock ?? 0}
                    </td>
                    {activeTab === "low_stock" ? (
                      <td className="px-4 py-3 font-mono text-xs">
                        {item.alertStock ?? "—"}
                      </td>
                    ) : (
                      <>
                        <td className="px-4 py-3 font-mono text-xs">
                          {item.affectedQty ?? "—"}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs">
                          {item.expiryDate ? String(item.expiryDate).slice(0, 10) : "—"}
                          {typeof item.daysRemaining === "number" && (
                            <span className="ms-2 text-muted-foreground">
                              ({item.daysRemaining}d)
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                          {item.purchaseReference || "—"}
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
