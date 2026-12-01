import { Loader2 } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useMutation } from "@/hooks/useMutation";
import {
  BOOSTA_SHIPPING_STATUSES,
  isBoostaShippingOrder,
} from "./shippingStatus";
import { useI18n } from "@/i18n/I18nProvider";

export default function ShippingStatusControl({ order, compact = false }) {
  const { t } = useI18n();
  const mutation = useMutation({
    url: `/sub_admin/orders/${order.id}/shiping-status`,
    method: "patch",
    invalidateKeys: [["orders"], ["order", order.id]],
    successMessage: "Order shipping status updated",
    errorMessage: "Failed to update order shipping status",
  });

  if (!isBoostaShippingOrder(order)) {
    return <span className="text-xs text-muted-foreground">—</span>;
  }

  return (
    <div
      className="inline-flex items-center gap-1.5"
      onClick={(event) => event.stopPropagation()}
    >
      <Select
        value={order.shiping_status || ""}
        onValueChange={(shiping_status) => mutation.mutate({ shiping_status })}
        disabled={mutation.isPending}
      >
        <SelectTrigger
          aria-label={t("Shipping status")}
          className={`${compact ? "h-7 min-w-[150px] px-2.5 text-xs" : "h-9 w-full"} capitalize`}
        >
          <SelectValue placeholder={t("Not updated")} />
        </SelectTrigger>
        <SelectContent>
          {BOOSTA_SHIPPING_STATUSES.map(({ value, label }) => (
            <SelectItem key={value} value={value} className="text-xs">
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {mutation.isPending && (
        <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
      )}
    </div>
  );
}
