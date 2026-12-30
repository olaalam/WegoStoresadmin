import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useGet } from "@/hooks/useGet";
import { useMutation } from "@/hooks/useMutation";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Copy,
  CreditCard,
  MapPin,
  Package,
  Phone,
  Receipt,
  RotateCcw,
  Truck,
  User,
  XCircle,
  Loader2,
  Info,
  ShoppingBag,
  Mail,
  FileText,
  Printer,
  Star,
  MessageSquareText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import OrderInvoice from "./OrderInvoice";
import { toast } from "sonner";
import ShippingStatusControl from "./ShippingStatusControl";
import { isBoostaShippingOrder } from "./shippingStatus";
import { useI18n } from "@/i18n/I18nProvider";

const STATUS_OPTIONS = [
  { value: "pending", label: "Pending", icon: Clock3 },
  { value: "approve", label: "Approved", icon: CheckCircle2 },
  { value: "faild", label: "Failed", icon: XCircle },
  { value: "canceled", label: "Cancelled", icon: XCircle },
  { value: "returned", label: "Returned", icon: RotateCcw },
  { value: "out_for_deliver", label: "Out for delivery", icon: Truck },
  { value: "delivered", label: "Delivered", icon: CheckCircle2 },
];

const STATUS_STYLES = {
  pending: {
    pill: "border-zinc-300 bg-zinc-100 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200",
    activeBtn:
      "border-zinc-500 bg-zinc-100 text-zinc-900 ring-1 ring-zinc-500 dark:border-zinc-500 dark:bg-zinc-800 dark:text-zinc-100",
  },
  approve: {
    pill: "border-zinc-400 bg-zinc-200 text-zinc-900 dark:border-zinc-600 dark:bg-zinc-700 dark:text-zinc-100",
    activeBtn:
      "border-zinc-600 bg-zinc-200 text-zinc-950 ring-1 ring-zinc-600 dark:border-zinc-400 dark:bg-zinc-700 dark:text-white",
  },

  faild: {
    pill: "border-zinc-800 bg-zinc-900 text-white dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-100",
    activeBtn:
      "border-black bg-zinc-900 text-white ring-1 ring-black dark:border-zinc-400 dark:bg-black dark:text-white",
  },
  canceled: {
    pill: "border-zinc-200 bg-zinc-50 text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300",
    activeBtn:
      "border-zinc-400 bg-zinc-50 text-zinc-700 ring-1 ring-zinc-400 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-200",
  },
  returned: {
    pill: "border-zinc-600 bg-zinc-700 text-white dark:border-zinc-500 dark:bg-zinc-700 dark:text-zinc-100",
    activeBtn:
      "border-zinc-700 bg-zinc-700 text-white ring-1 ring-zinc-700 dark:border-zinc-400 dark:bg-zinc-700 dark:text-white",
  },
  out_for_deliver: {
    pill: "border-zinc-500 bg-zinc-300 text-zinc-900 dark:border-zinc-500 dark:bg-zinc-700 dark:text-zinc-100",
    activeBtn:
      "border-zinc-700 bg-zinc-300 text-zinc-950 ring-1 ring-zinc-700 dark:border-zinc-400 dark:bg-zinc-700 dark:text-white",
  },
  delivered: {
    pill: "border-zinc-400 bg-zinc-200 text-zinc-900 dark:border-zinc-600 dark:bg-zinc-700 dark:text-zinc-100",
    activeBtn:
      "border-zinc-600 bg-zinc-200 text-zinc-950 ring-1 ring-zinc-600 dark:border-zinc-400 dark:bg-zinc-700 dark:text-white",
  },
};

function formatAmount(value) {
  const amount = Number(value);
  return Number.isFinite(amount) ? `${amount.toFixed(2)} EGP` : "0.00 EGP";
}

function formatDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
}

function formatTime(value, fallbackDate) {
  if (value) return value;
  if (!fallbackDate) return null;
  const date = new Date(fallbackDate);
  return Number.isNaN(date.getTime())
    ? null
    : date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function DetailField({ icon: Icon, label, value, highlight = false }) {
  const { t } = useI18n();
  const hasValue = value !== undefined && value !== null && value !== "";

  return (
    <div className="flex items-start gap-2.5 text-sm">
      {Icon && (
        <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
      )}
      <div className="min-w-0 flex-1">
        <span className="text-xs text-muted-foreground">{t(label)}: </span>
        {hasValue ? (
          <span
            className={`break-words text-xs font-semibold ${
              highlight
                ? "rounded-md border border-zinc-300 bg-zinc-100/80 px-2 py-0.5 text-zinc-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                : "text-foreground"
            }`}
          >
            {value}
          </span>
        ) : (
          <span className="text-xs font-medium text-muted-foreground">
            {t("Not Specified")}
          </span>
        )}
      </div>
    </div>
  );
}

function PanelCard({ title, icon: Icon, children, className = "" }) {
  const { t } = useI18n();
  return (
    <section
      className={`rounded-xl border border-border/70 bg-card p-5 shadow-xs ${className}`}
    >
      <div className="mb-4 flex items-center gap-2 border-b border-border/50 pb-3">
        {Icon && <Icon className="h-4 w-4 text-zinc-700 dark:text-zinc-300" />}
        <h2 className="text-sm font-bold text-foreground">{t(title)}</h2>
      </div>
      {children}
    </section>
  );
}

export default function OrderDetail() {
  const { language, t } = useI18n();
  const { id } = useParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState("");
  const [reasonDialogOpen, setReasonDialogOpen] = useState(false);
  const [pendingStatus, setPendingStatus] = useState("");
  const [rejectReason, setRejectReason] = useState("");

  const { data, isLoading, isError, refetch } = useGet({
    key: ["order", id, language],
    url: `/sub_admin/orders/${id}`,
    params: { lang: language },
  });

  const order = data?.data?.order;

  const updateStatusMutation = useMutation({
    url: `/sub_admin/orders/${id}/status`,
    method: "patch",
    invalidateKeys: [["order", id], ["orders"], ["order-counts"]],
    successMessage: "Order status updated",
    errorMessage: "Failed to update order status",
    onSuccess: (_, variables) => {
      setStatus(variables.status);
      setReasonDialogOpen(false);
      setPendingStatus("");
      setRejectReason("");
    },
  });

  const handleStatusSelect = (nextStatus) => {
    if (nextStatus === selectedStatus) return;
    if (nextStatus === "reject" || nextStatus === "canceled") {
      setPendingStatus(nextStatus);
      setRejectReason("");
      setReasonDialogOpen(true);
      return;
    }
    updateStatusMutation.mutate({ status: nextStatus });
  };

  const handleCopyPhone = async (phone) => {
    if (!phone) return;
    try {
      await navigator.clipboard.writeText(String(phone));
      toast.success(t("Phone number copied"));
    } catch {
      toast.error(t("Could not copy phone number"));
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-zinc-700 dark:text-zinc-300" />
      </div>
    );
  }

  if (isError || !order) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-4 rounded-xl border border-border/70 bg-card p-6 text-muted-foreground">
        <p>{t(isError ? "Could not load this order." : "Order not found.")}</p>
        <div className="flex items-center gap-2">
          {isError && (
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              {t("Try again")}
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate("/orders")}
          >
            {t("Back to Orders")}
          </Button>
        </div>
      </div>
    );
  }

  const selectedStatus = status || order.status;
  const address = order.address;
  const customerName =
    order.customer_name || order.customer?.name || t("Guest");
  const customerPhone = order.customer_phone || order.customer?.phone;
  const customerEmail = order.customer_email || order.customer?.email;
  const paymentMethod =
    order.payment_method_details?.name || order.payment_method;
  const shippingMethod = order.shipping || order.shiping;
  const rawDate = order.createdAt || order.created_at || order.order_date;
  const orderDate = formatDate(rawDate);
  const orderTime = formatTime(order.order_time || order.time, rawDate);

  const cityAndZone = [address?.city?.name, address?.zone?.name]
    .filter(Boolean)
    .join(" / ");
  const fullAddress = [
    address?.address,
    address?.street ? t("Street: {street}", { street: address.street }) : null,
    address?.building_num
      ? t("Building {number}", { number: address.building_num })
      : null,
    address?.floor ? t("Floor {number}", { number: address.floor }) : null,
    address?.additional_data,
  ]
    .filter(Boolean)
    .join(" • ");

  const discountAmount = Number(order.discount || 0);
  const shippingAmount = Number(
    order.shiping_price ?? order.shipping_price ?? 0
  );
  const taxAmount = Number(order.tax || 0);

  return (
    <div className="space-y-5">
      {/* Top Order Action Bar (matches reference top strip) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/70 bg-card px-4 py-3 shadow-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate("/orders")}
            aria-label={t("Back to orders")}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-zinc-700 via-zinc-900 to-black text-white shadow-sm transition-all hover:from-zinc-800 hover:via-black hover:to-black"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <span className="rounded-md border border-border bg-muted/40 px-2.5 py-1 font-mono text-xs font-bold text-foreground">
            {t("ORDER #{orderNumber}", {
              orderNumber: order.order_number ?? order.id?.slice(0, 8),
            })}
          </span>

          <span
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold capitalize ${
              STATUS_STYLES[selectedStatus]?.pill ||
              "border-border bg-muted text-foreground"
            }`}
          >
            <Clock3 className="h-3.5 w-3.5" />
            {t(
              STATUS_OPTIONS.find((option) => option.value === selectedStatus)
                ?.label || selectedStatus
            )}
          </span>

          {shippingMethod && (
            <span className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 bg-zinc-100 px-2.5 py-1 text-xs font-semibold text-zinc-700 capitalize dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
              <Truck className="h-3.5 w-3.5" />
              {shippingMethod}
            </span>
          )}

          {paymentMethod && (
            <span className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 bg-zinc-100 px-2.5 py-1 text-xs font-semibold text-zinc-700 capitalize dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
              <CreditCard className="h-3.5 w-3.5" />
              {paymentMethod}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {order.receipt && (
            <a
              href={order.receipt}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-gradient-to-br from-zinc-700 via-zinc-900 to-black px-3 text-xs font-bold text-white shadow-sm transition-all hover:from-zinc-800 hover:via-black hover:to-black"
            >
              <Receipt className="h-3.5 w-3.5" />
              {t("Receipt")}
            </a>
          )}
          <Button
            type="button"
            size="sm"
            onClick={() => window.print()}
            className="h-8 gap-1.5 rounded-lg bg-gradient-to-br from-zinc-700 via-zinc-900 to-black text-xs font-bold text-white shadow-sm hover:from-zinc-800 hover:via-black hover:to-black"
          >
            <Printer className="h-3.5 w-3.5" />
            {t("Print")}
          </Button>
        </div>
      </div>

      {/* Main 2-Column Layout (Left wide column + Right sidebar) */}
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
        {/* Left Column */}
        <div className="space-y-5 xl:col-span-8">
          {/* Order Details */}
          <PanelCard title="Order Details" icon={Info}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <DetailField
                icon={Package}
                label="Branch"
                value={order.branchName || order.branch?.name || order.branch_name}
              />
              <DetailField
                icon={MapPin}
                label="Zone"
                value={cityAndZone || address?.zone?.name}
              />
              <DetailField
                icon={CalendarDays}
                label="Order Date"
                value={orderDate}
              />
              <DetailField
                icon={Clock3}
                label="Order Time"
                value={orderTime}
              />
              <DetailField
                icon={CreditCard}
                label="Transaction ID"
                value={order.transaction_id}
              />
              <DetailField icon={Info} label="Order Type" value={order.type && t(order.type === "pos" ? "POS" : "Online")} />
              <DetailField icon={Truck} label="Tracking Number" value={order.shipping_tracking_number} />
              <DetailField icon={CalendarDays} label="Last Updated" value={order.updatedAt && new Date(order.updatedAt).toLocaleString(language)} />
              <DetailField icon={User} label="Customer ID" value={order.customerId} />
              {order.type === "pos" &&
                [
                  ["Point of Sale", order.pointOfSaleName || order.pointOfSaleId],
                  ["Cashier", order.cashierName || order.cashierId],
                  ["Shift", order.shiftName || order.shiftId],
                  ["Worked Shift ID", order.cashierShiftId],
                ].map(([label, value]) => (
                  <DetailField key={label} icon={Info} label={label} value={value} />
                ))}
              {order.rate !== undefined && order.rate !== null && (
                <DetailField
                  icon={Star}
                  label="Customer Rating"
                  value={`${Number(order.rate)} / 5`}
                  highlight
                />
              )}
              {order.comment && (
                <div className="sm:col-span-2">
                  <DetailField
                    icon={MessageSquareText}
                    label="Customer Review"
                    value={order.comment}
                    highlight
                  />
                </div>
              )}
              <div className="sm:col-span-2">
                <DetailField
                  icon={FileText}
                  label="Order Notes"
                  value={order.notes || order.order_notes || "-"}
                  highlight
                />
              </div>
              {order.reject_reason && (
                <div className="sm:col-span-2">
                  <DetailField
                    icon={Info}
                    label="Reject / Cancel Reason"
                    value={order.reject_reason}
                    highlight
                  />
                </div>
              )}
            </div>
          </PanelCard>

          {/* Order Items */}
          <PanelCard title="Order Items" icon={ShoppingBag}>
            {Array.isArray(order.products) && order.products.length > 0 ? (
              <div className="overflow-x-auto rounded-lg border border-border/60">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-border/60 bg-muted/40">
                      {[
                        "#",
                        "Product",
                        "Attributes",
                        "Qty",
                        "Price",
                        "Discount",
                        "Tax",
                        "Total",
                      ].map((h) => (
                        <th
                          key={h}
                          className="whitespace-nowrap px-3.5 py-2.5 text-start text-[11px] font-bold tracking-wider text-muted-foreground uppercase"
                        >
                          {h === "#" ? h : t(h)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {order.products.map((product, index) => {
                      const attributes = Array.isArray(product.attributes)
                        ? product.attributes
                            .map((attr) => {
                              if (typeof attr === "string") return attr;
                              const val =
                                typeof attr.value === "object"
                                  ? attr.value?.name
                                  : attr.value;
                              const isAr = language === "ar";
                              const value = (isAr && attr.value?.nameAr) || val;
                              return [(isAr && attr.nameAr) || attr.name, value].filter(Boolean).join(": ");
                            })
                            .filter(Boolean)
                            .join(", ")
                        : "";

                      const quantity = product.quantity ?? product.qty ?? 0;
                      const total =
                        product.final_price ??
                        product.total ??
                        Number(product.price || 0) * Number(quantity);

                      return (
                        <tr
                          key={product.id || product._id || index}
                          className="hover:bg-muted/20"
                        >
                          <td className="px-3.5 py-3 text-xs text-muted-foreground">
                            {index + 1}
                          </td>
                          <td className="px-3.5 py-3">
                            <p className="text-xs font-bold text-foreground">
                              {product.name || product.product?.name || t("Product")}
                            </p>
                            <p className="mt-0.5 text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">
                              {t("Price: {price} • Qty: {quantity}", {
                                price: Number(product.price || 0).toFixed(2),
                                quantity,
                              })}
                            </p>
                          </td>
                          <td className="px-3.5 py-3 text-xs text-muted-foreground">
                            {attributes || "—"}
                          </td>
                          <td className="px-3.5 py-3 text-xs font-medium">
                            {quantity}
                          </td>
                          <td className="px-3.5 py-3 text-xs">
                            {formatAmount(product.price)}
                          </td>
                          <td className="px-3.5 py-3 text-xs text-zinc-600 dark:text-zinc-400">
                            {formatAmount(product.discount)}
                          </td>
                          <td className="px-3.5 py-3 text-xs">
                            {formatAmount(product.tax)}
                          </td>
                          <td className="px-3.5 py-3 text-xs font-bold text-foreground">
                            {formatAmount(total)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                {t("No items in this order.")}
              </p>
            )}
          </PanelCard>

          {/* Payment Summary */}
          <PanelCard title="Payment Summary" icon={CreditCard}>
            <div className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between text-xs flex-wrap gap-2">
                <span className="text-muted-foreground">{t("Subtotal")}</span>
                <span className="font-medium text-foreground">
                  {formatAmount(order.price)}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs flex-wrap gap-2">
                <span className="text-muted-foreground">{t("Tax")}</span>
                <span className="font-medium text-foreground">
                  {formatAmount(taxAmount)}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs flex-wrap gap-2">
                <span className="text-muted-foreground">{t("Shipping / Delivery")}</span>
                <span className="font-medium text-foreground">
                  {formatAmount(shippingAmount)}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs flex-wrap gap-2">
                <span className="font-medium text-zinc-600 dark:text-zinc-300">
                  {t("Discount Amount")}
                </span>
                <span className="font-semibold text-zinc-600 dark:text-zinc-300">
                  {discountAmount > 0
                    ? `- ${formatAmount(discountAmount)}`
                    : formatAmount(0)}
                </span>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-border/70 pt-3 flex-wrap gap-2">
                <span className="text-sm font-bold text-foreground">
                  {t("Total Amount")}
                </span>
                <span className="text-base font-extrabold text-zinc-950 dark:text-zinc-100">
                  {formatAmount(order.final_price)}
                </span>
              </div>

              {[
                ["Payment Status", order.paymentStatus && t(order.paymentStatus)],
                ["Paid Amount", order.paidAmount != null && formatAmount(order.paidAmount)],
                ["Due Amount", order.dueAmount != null && formatAmount(order.dueAmount)],
                // The doc does not define the installment fields, so show its plain values.
                ...Object.entries(order.installment || {})
                  .filter(([, v]) => v !== null && typeof v !== "object")
                  .map(([k, v]) => [`Installment: ${k}`, String(v)]),
              ]
                .filter(([, value]) => value)
                .map(([label, value]) => (
                  <div key={label} className="flex items-center justify-between text-xs flex-wrap gap-2">
                    <span className="text-muted-foreground">{t(label)}</span>
                    <span className="font-medium text-foreground">{value}</span>
                  </div>
                ))}

              {order.receipt && (
                <div className="pt-2">
                  <a
                    href={order.receipt}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-700 hover:text-black hover:underline dark:text-zinc-300 dark:hover:text-white"
                  >
                    <Receipt className="h-3.5 w-3.5" />
                    {t("View Payment Receipt")}
                  </a>
                </div>
              )}
            </div>
          </PanelCard>
        </div>

        {/* Right Sidebar */}
        <div className="space-y-5 xl:col-span-4">
          {/* Customer Information */}
          <PanelCard title="Customer Information" icon={User}>
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-muted-foreground">{t("Name")}:</span>
                <span className="font-bold text-zinc-900 dark:text-white">
                  {customerName}
                </span>
              </div>

              {customerPhone && (
                <div className="flex items-center justify-between gap-2 text-xs flex-wrap">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-zinc-600 dark:text-zinc-400" />
                    <span className="text-muted-foreground">{t("Contact")}:</span>
                    <span className="truncate font-semibold text-foreground">
                      {customerPhone}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyPhone(customerPhone)}
                    title={t("Copy phone number")}
                    aria-label={t("Copy phone number")}
                    className="rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              <div className="flex items-start gap-1.5 text-xs">
                <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <span className="text-muted-foreground">{t("Email")}:</span>
                <span className="break-all font-medium text-foreground">
                  {customerEmail || t("Not Specified")}
                </span>
              </div>

              <div className="flex items-start gap-1.5 text-xs">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <span className="text-muted-foreground">{t("Address")}:</span>
                <span className="font-medium text-foreground">
                  {fullAddress || t("Not Specified")}
                </span>
              </div>

              {address?.map_url && (
                <a
                  href={address.map_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-700 hover:text-black hover:underline dark:text-zinc-300 dark:hover:text-white"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  {t("View on Map")}
                </a>
              )}
            </div>
          </PanelCard>

          {/* Change Order Status */}
          <PanelCard title="Change Order Status" icon={Info}>
            <div className="grid grid-cols-2 gap-2.5">
              {STATUS_OPTIONS.map(({ value, label, icon: Icon }) => {
                const isSelected = selectedStatus === value;
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={isSelected}
                    disabled={updateStatusMutation.isPending}
                    onClick={() => handleStatusSelect(value)}
                    className={`flex min-h-10 items-center gap-2 rounded-lg border px-3 py-2 text-start text-xs font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-60 ${
                      isSelected
                        ? STATUS_STYLES[value]?.activeBtn ||
                          "border-primary bg-primary/10 text-primary"
                        : "border-border/80 bg-background text-muted-foreground hover:border-border hover:bg-muted/50 hover:text-foreground"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{t(label)}</span>
                  </button>
                );
              })}
            </div>

            {updateStatusMutation.isPending && (
              <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-zinc-700 dark:text-zinc-300" />
                {t("Updating status...")}
              </div>
            )}

            {!STATUS_OPTIONS.some((option) => option.value === selectedStatus) && (
              <p className="mt-3 text-xs text-muted-foreground">
                {t("Current status:")}{" "}
                <strong className="capitalize">
                  {t(
                    STATUS_OPTIONS.find((option) => option.value === selectedStatus)
                      ?.label || selectedStatus
                  )}
                </strong>
              </p>
            )}
          </PanelCard>

          {isBoostaShippingOrder(order) && (
            <PanelCard title="Shipping Status" icon={Truck}>
              <ShippingStatusControl order={order} />
            </PanelCard>
          )}

          <Dialog open={reasonDialogOpen} onOpenChange={setReasonDialogOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {t(pendingStatus === "reject" ? "Reject order" : "Cancel order")}
                </DialogTitle>
                <DialogDescription>
                  {t("A reason is required to {action} this order.", {
                    action: t(pendingStatus === "reject" ? "reject" : "cancel"),
                  })}
                </DialogDescription>
              </DialogHeader>
              <textarea
                value={rejectReason}
                onChange={(event) => setRejectReason(event.target.value)}
                placeholder={t("Enter the reason")}
                className="min-h-24 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                required
              />
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setReasonDialogOpen(false)}
                >
                  {t("Back")}
                </Button>
                <Button
                  type="button"
                  disabled={
                    !rejectReason.trim() || updateStatusMutation.isPending
                  }
                  onClick={() =>
                    updateStatusMutation.mutate({
                      status: pendingStatus,
                      reject_reason: rejectReason.trim(),
                    })
                  }
                >
                  {updateStatusMutation.isPending && (
                    <Loader2 className="me-2 h-4 w-4 animate-spin" />
                  )}
                  {t("Confirm")}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
            <OrderInvoice order={order} />
      </div>
    </div>

  );
}