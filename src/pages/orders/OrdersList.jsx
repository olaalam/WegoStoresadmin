import { useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useGet } from "@/hooks/useGet";
import { useMutation } from "@/hooks/useMutation";
import { useQueryClient } from "@tanstack/react-query";
import { useSocket } from "@/hooks/useSocket";
import useNotificationStore from "@/store/useNotificationStore";
import {
  ShoppingBag,
  RefreshCw,
  Eye,
  Search,
  ChevronLeft,
  ChevronRight,
  Copy,
  User,
  Phone,
  CreditCard,
  Loader2,
  Star,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import ShippingStatusControl from "./ShippingStatusControl";
import { useI18n } from "@/i18n/I18nProvider";

const STATUS_OPTIONS = [
  "pending",
  "approve",

  "faild",
  "canceled",
  "confirmed",
  "returned",
  "out_for_deliver",
  "delivered",
];
const FILTER_STATUS_OPTIONS = [
  "pending",
  "approve",

  "canceled",
  "confirmed",
  "returned",
  "out_for_deliver",
  "delivered",
];

const STATUS_BADGES = {
  pending:
    "border-zinc-300 bg-zinc-100 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200",
  approve:
    "border-zinc-400 bg-zinc-200 text-zinc-900 dark:border-zinc-600 dark:bg-zinc-700 dark:text-zinc-100",

  faild:
    "border-zinc-800 bg-zinc-900 text-white dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-100",
  canceled:
    "border-zinc-200 bg-zinc-50 text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300",
  confirmed:
    "border-zinc-400 bg-zinc-200 text-zinc-900 dark:border-zinc-600 dark:bg-zinc-700 dark:text-zinc-100",
  returned:
    "border-zinc-600 bg-zinc-700 text-white dark:border-zinc-500 dark:bg-zinc-700 dark:text-zinc-100",
  out_for_deliver:
    "border-zinc-500 bg-zinc-300 text-zinc-900 dark:border-zinc-500 dark:bg-zinc-700 dark:text-zinc-100",
  delivered:
    "border-zinc-400 bg-zinc-200 text-zinc-900 dark:border-zinc-600 dark:bg-zinc-700 dark:text-zinc-100",
};

const ALL = "__all__";
const OTHER_PAYMENT_TYPES = [
  "cash",
  "paymob",
  "vodafone_cash",
  "paymob_wallet",
  "fawry",
  "gedia",
  "geidea",
  "kashier",
];

const STATUS_LABELS = {
  approve: "Accepted",
  confirmed: "Confirmed",

  faild: "Failed",
  canceled: "Cancelled",
  out_for_deliver: "Out for delivery",
  delivered: "Delivered",
};

const ROUTE_TO_STATUS = {
  pending: "pending",
  confirmed: "confirmed",
  accepted: "approve",

  cancelled: "canceled",
  returned: "returned",
  "out-for-deliver": "out_for_deliver",
  delivered: "delivered",
};

const STATUS_TO_ROUTE = Object.fromEntries(
  Object.entries(ROUTE_TO_STATUS).map(([route, status]) => [status, route])
);

function formatMoney(val) {
  const num = Number(val);
  return Number.isFinite(num) ? `${num.toFixed(2)} EGP` : "0.00 EGP";
}

/**
 * Converts a `datetime-local` string ("YYYY-MM-DDTHH:mm") into backend format.
 * Default returns ISO string (e.g. "2026-12-01T08:00:00.000Z").
 * If your backend expects "YYYY-MM-DD HH:mm:ss", use:
 * return `${value.replace("T", " ")}:${endOfMinute ? "59" : "00"}`;
 */
function toBackendDateTime(value, endOfMinute = false) {
  if (!value) return undefined;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  if (endOfMinute && parsed.getSeconds() === 0) {
    parsed.setSeconds(59, 999);
  }
  return parsed.toISOString();
}

function InlineStatusSelect({ order }) {
  const { t } = useI18n();
  const [updatingId, setUpdatingId] = useState(null);
  const [reasonDialogOpen, setReasonDialogOpen] = useState(false);
  const [pendingStatus, setPendingStatus] = useState("");
  const [rejectReason, setRejectReason] = useState("");

  const updateStatusMutation = useMutation({
    url: `/sub_admin/orders/${order.id}/status`,
    method: "patch",
    invalidateKeys: [["orders"], ["order", order.id], ["order-counts"]],
    successMessage: "Order status updated",
    errorMessage: "Failed to update order status",
    onSuccess: () => {
      setReasonDialogOpen(false);
      setPendingStatus("");
      setRejectReason("");
    },
    onSettled: () => setUpdatingId(null),
  });

  const isUpdating =
    updateStatusMutation.isPending && updatingId === order.id;

  const handleStatusChange = (nextStatus) => {
    if (!nextStatus || nextStatus === order.status) return;
    if (nextStatus === "reject" || nextStatus === "canceled") {
      setPendingStatus(nextStatus);
      setRejectReason("");
      setReasonDialogOpen(true);
      return;
    }
    setUpdatingId(order.id);
    updateStatusMutation.mutate({ status: nextStatus });
  };

  return (
    <>
      <div onClick={(e) => e.stopPropagation()} className="inline-flex items-center gap-1.5">
        <Select
          value={order.status}
          onValueChange={handleStatusChange}
          disabled={isUpdating}
        >
          <SelectTrigger
            className={`h-7 w-auto min-w-[112px] rounded-full border px-2.5 text-xs font-semibold capitalize shadow-none transition-colors ${
              STATUS_BADGES[order.status] ||
              "border-border bg-muted text-foreground"
            }`}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STATUS_OPTIONS.map((s) => (
              <SelectItem key={s} value={s} className="text-xs capitalize">
                {STATUS_LABELS[s] || s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {isUpdating && (
          <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
        )}
      </div>

      <Dialog open={reasonDialogOpen} onOpenChange={setReasonDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {pendingStatus === "reject" ? t("Reject order") : t("Cancel order")}
            </DialogTitle>
            <DialogDescription>
              {t("A reason is required to")}{" "}{pendingStatus === "reject" ? t("reject") : t("cancel")}{" "}{t("this order.")}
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
              disabled={!rejectReason.trim() || updateStatusMutation.isPending}
              onClick={() => {
                setUpdatingId(order.id);
                updateStatusMutation.mutate({
                  status: pendingStatus,
                  reject_reason: rejectReason.trim(),
                });
              }}
            >
              {updateStatusMutation.isPending && (
                <Loader2 className="me-2 h-4 w-4 animate-spin" />
              )}
              {t("Confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default function OrdersList() {
  const { language, t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const addLive = useNotificationStore((s) => s.addLive);

  const [page, setPage] = useState(1);
  const queryStatus = searchParams.get("status");
  const routeSegment = location.pathname.split("/")[2];
  const isRated = routeSegment === "rated";
  const status =
    ROUTE_TO_STATUS[routeSegment] ||
    (FILTER_STATUS_OPTIONS.includes(queryStatus) ? queryStatus : ALL);
  const [search, setSearch] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [customerId, setCustomerId] = useState(ALL);
  const [branchId, setBranchId] = useState(ALL);
  const [paymentMethodFilter, setPaymentMethodFilter] = useState(ALL);

  const paymentMethodParams =
    paymentMethodFilter.startsWith("id:")
      ? { payment_method_id: paymentMethodFilter.slice(3) }
      : paymentMethodFilter.startsWith("name:")
        ? { payment_method: paymentMethodFilter.slice(5) }
        : {};

  const formattedDateFrom = toBackendDateTime(dateFrom, false);
  const formattedDateTo = toBackendDateTime(dateTo, true);

  const params = {
    lang: language,
    page,
    limit: 10,
    ...(search.trim() ? { search: search.trim() } : {}),
    ...(formattedDateFrom ? { dateFrom: formattedDateFrom } : {}),
    ...(formattedDateTo ? { dateTo: formattedDateTo } : {}),
    ...(customerId !== ALL ? { customer_id: customerId } : {}),
    ...(branchId !== ALL ? { branchId } : {}),
    ...paymentMethodParams,
    ...(status !== ALL ? { status } : {}),
  };
  const ordersUrl = isRated ? "/sub_admin/orders/rated" : "/sub_admin/orders";

  const { data, isLoading, isFetching, refetch } = useGet({
    key: ["orders", isRated ? "rated" : status, language],
    url: ordersUrl,
    params,
  });
  const { data: listsData } = useGet({
    key: ["orders-lists", language],
    url: "/sub_admin/orders/lists",
    params: { lang: language },
  });
  const { data: countsData } = useGet({
    key: ["order-counts", language],
    url: "/sub_admin/orders/counts",
    params: { lang: language },
  });

  useSocket({
    new_order: (order) => {
      toast.success(
        t("New order #{orderNumber} received!", {
          orderNumber: order.id.slice(0, 8),
        })
      );
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["order-counts"] });
    },
    new_notification: (notif) => {
      addLive(notif);
    },
  });

  const { data: branchesData } = useGet({
    key: ["branches-select", language],
    url: "/sub_admin/branches/select",
  });
  const branches = Array.isArray(branchesData?.data)
    ? branchesData.data
    : branchesData?.data?.branches || [];

  const orders = data?.data?.orders || [];
  const meta = data?.data?.pagination || data?.data || {};
  const pagination = {
    ...meta,
    totalPages:
      meta.totalPages ?? (meta.total && meta.limit ? Math.ceil(meta.total / meta.limit) : 0),
  };
  const customers = listsData?.data?.customers || [];
  const paymentMethods = listsData?.data?.payment_methods || [];
  const orderCounts = countsData?.data?.counts || {};

  const updateFilter = (setter, value) => {
    setter(value);
    setPage(1);
  };

  const updateStatus = (value) => {
    setPage(1);
    if (isRated) {
      navigate(
        value === ALL
          ? "/orders/rated"
          : `/orders/rated?status=${value}`,
        { replace: true }
      );
      return;
    }

    if (value === ALL) {
      navigate("/orders", { replace: true });
      return;
    }

    navigate(`/orders/${STATUS_TO_ROUTE[value]}`, { replace: true });
  };

  const handleCopyPhone = async (e, phone) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(String(phone));
      toast.success(t("Phone number copied"));
    } catch {
      toast.error(t("Could not copy phone number"));
    }
  };
  const tableHeadings = [
    "#",
    "Order ID",
    "Customer Info",
    "Discount",
    "Total Amount",
    "Payment Method",
    "Status",
    "Shipping Status",
    ...(isRated ? ["Rating", "Comment"] : []),
    "Actions",
  ];

  return (
    <div className="space-y-5">
      {/* Top Title Card */}
      <div className="rounded-xl border border-border/70 bg-card p-5 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-zinc-900 to-zinc-600 text-white shadow-sm shadow-black/15">
              <ShoppingBag className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-gradient text-xl font-bold tracking-tight">
                {t(isRated ? "Rated Orders" : "Orders Management")}
              </h1>
              <p className="text-xs text-muted-foreground sm:text-sm">
                {isRated
                  ? t("Review customer ratings and comments on completed orders")
                  : t("Manage and monitor customer orders")}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {pagination.total !== undefined && (
              <span className="rounded-lg border border-border bg-muted/50 px-3 py-1.5 text-xs font-semibold text-foreground">
                {t("Total: {total}", { total: pagination.total })}
              </span>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              disabled={isFetching}
              className="h-9 gap-2 rounded-lg border-border/80 bg-background hover:bg-muted/60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`}
              />
              {t("Refresh")}
            </Button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="mt-4 grid grid-cols-1 gap-3 border-t border-border/60 pt-4 sm:grid-cols-2 xl:grid-cols-8">
          <div className="relative w-full sm:col-span-2">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder={t("Search order number, customer name, phone...")}
              className="h-9 rounded-lg border-border/80 bg-background ps-9 text-sm"
              value={search}
              onChange={(e) => updateFilter(setSearch, e.target.value)}
            />
          </div>

          <Select
            value={status}
            onValueChange={(v) => {
              updateStatus(v);
            }}
          >
            <SelectTrigger className="h-9 w-full rounded-lg border-border/80 bg-background text-sm">
              <SelectValue placeholder={t("All Statuses")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{t("All Statuses")}</SelectItem>
              {FILTER_STATUS_OPTIONS.map((s) => (
                <SelectItem key={s} value={s} className="capitalize">
                  {STATUS_LABELS[s] || s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={customerId}
            onValueChange={(value) => updateFilter(setCustomerId, value)}
          >
            <SelectTrigger className="h-9 w-full rounded-lg border-border/80 bg-background text-sm">
              <SelectValue placeholder={t("All customers")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{t("All customers")}</SelectItem>
              {customers.map((customer) => (
                <SelectItem key={customer.id} value={customer.id}>
                  {customer.name || customer.phone || customer.id}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={branchId} onValueChange={(v) => updateFilter(setBranchId, v)}>
            <SelectTrigger className="h-9 w-full rounded-lg border-border/80 bg-background text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{t("All branches")}</SelectItem>
              {branches.map((b) => (
                <SelectItem key={b.id} value={b.id}>
                  {(language === "ar" && b.nameAr) || b.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={paymentMethodFilter}
            onValueChange={(value) =>
              updateFilter(setPaymentMethodFilter, value)
            }
          >
            <SelectTrigger className="h-9 w-full rounded-lg border-border/80 bg-background text-sm">
              <SelectValue placeholder={t("All payment methods")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{t("All payment methods")}</SelectItem>
              {paymentMethods.map((method) => (
                <SelectItem key={method.id} value={`id:${method.id}`}>
                  {method.name}
                </SelectItem>
              ))}
              {OTHER_PAYMENT_TYPES.map((method) => (
                <SelectItem key={method} value={`name:${method}`}>
                  {method}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Input
            type="datetime-local"
            aria-label={t("Orders from date and time")}
            value={dateFrom}
            onChange={(event) => updateFilter(setDateFrom, event.target.value)}
            className="h-9 rounded-lg border-border/80 bg-background text-sm"
          />
          <Input
            type="datetime-local"
            aria-label={t("Orders to date and time")}
            value={dateTo}
            onChange={(event) => updateFilter(setDateTo, event.target.value)}
            className="h-9 rounded-lg border-border/80 bg-background text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {FILTER_STATUS_OPTIONS.map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => updateStatus(status === value ? ALL : value)}
            className={`rounded-xl border px-4 py-3 text-start transition-colors ${
              status === value
                ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950"
                : "border-border/70 bg-card text-foreground hover:bg-muted/50"
            }`}
          >
            <span className="block text-xs capitalize opacity-80">
              {t(STATUS_LABELS[value] || value)}
            </span>
            <span className="mt-1 block text-lg font-bold">
              {orderCounts[value] ?? 0}
            </span>
          </button>
        ))}
      </div>

      {/* Table Card */}
      <div className="overflow-hidden rounded-xl border border-border/70 bg-card shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-border/70 bg-muted/40">
                {tableHeadings.map((heading) => (
                  <th
                    key={heading}
                    className="whitespace-nowrap px-4 py-3.5 text-start text-[11px] font-bold tracking-wider text-muted-foreground uppercase"
                  >
                    {heading === "#" ? heading : t(heading)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {isLoading
                ? Array.from({ length: 6 }).map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      {Array.from({
                        length: 9 + (isRated ? 2 : 0),
                      }).map((__, j) => (
                        <td key={j} className="px-4 py-3.5">
                          <div className="h-4 w-20 rounded bg-muted" />
                        </td>
                      ))}
                    </tr>
                  ))
                : orders.map((order, idx) => {
                    const rowNumber =
                      ((pagination.page || page) - 1) * (pagination.limit || 10) +
                      idx +
                      1;
                    const discountVal = Number(order.discount || 0);
                    const paymentLabel =
                      order.payment_method_details?.name ||
                      order.payment_method ||
                      "—";

                    return (
                      <tr
                        key={order.id}
                        onClick={(event) => {
                          if (
                            event.target.closest(
                              "button, a, input, textarea, select, [role='combobox'], [role='dialog'], [role='menu'], [data-radix-popper-content-wrapper]"
                            )
                          ) {
                            return;
                          }
                          navigate(`/orders/${order.id}`);
                        }}
                        className="cursor-pointer transition-colors hover:bg-zinc-100/70 dark:hover:bg-zinc-800/50"
                      >
                        <td className="px-4 py-3.5 text-xs font-medium text-muted-foreground">
                          {rowNumber}
                        </td>

                        <td className="px-4 py-3.5">
                          <span className="font-mono text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                            #{order.order_number ?? order.id?.slice(0, 8)}
                          </span>
                        </td>

                        <td className="px-4 py-3.5">
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                              <User className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                              <span>
                                {order.customer_name || order.customer?.name || (
                                  <span className="font-normal text-muted-foreground">
                                    {t("Guest")}
                                  </span>
                                )}
                              </span>
                            </div>

                            {(order.customer_phone || order.customer?.phone) && (
                              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                <Phone className="h-3 w-3 shrink-0" />
                                <span>
                                  {order.customer_phone || order.customer?.phone}
                                </span>
                                <button
                                  type="button"
                                  title={t("Copy phone number")}
                                  aria-label={t("Copy phone number")}
                                  onClick={(e) =>
                                    handleCopyPhone(
                                      e,
                                      order.customer_phone || order.customer?.phone
                                    )
                                  }
                                  className="rounded p-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                                >
                                  <Copy className="h-3 w-3" />
                                </button>
                              </div>
                            )}
                          </div>
                        </td>

                        <td className="px-4 py-3.5 text-xs font-semibold">
                          {discountVal > 0 ? (
                            <span className="text-zinc-600 dark:text-zinc-300">
                              {formatMoney(discountVal)}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </td>

                        <td className="px-4 py-3.5 text-xs font-bold text-zinc-950 dark:text-zinc-100">
                          {formatMoney(order.final_price)}
                        </td>

                        <td className="px-4 py-3.5">
                          <span className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-700 capitalize dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
                            <CreditCard className="h-3 w-3" />
                            {paymentLabel}
                          </span>
                        </td>

                        <td className="px-4 py-3.5">
                          <InlineStatusSelect order={order} />
                        </td>

                        <td className="px-4 py-3.5">
                          <ShippingStatusControl order={order} compact />
                        </td>

                        {isRated && (
                          <>
                            <td className="whitespace-nowrap px-4 py-3.5">
                              {Number.isFinite(Number(order.rate)) ? (
                                <span className="inline-flex items-center gap-1 text-xs font-semibold">
                                  <Star className="h-3.5 w-3.5 fill-current text-amber-500" />
                                  {Number(order.rate)}
                                </span>
                              ) : (
                                "—"
                              )}
                            </td>
                            <td
                              className="max-w-[240px] px-4 py-3.5 text-xs text-muted-foreground"
                              title={order.comment || ""}
                            >
                              <span className="line-clamp-2">
                                {order.comment || "—"}
                              </span>
                            </td>
                          </>
                        )}

                        <td
                          className="px-4 py-3.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 gap-1.5 rounded-lg border-border/80 px-2.5 text-xs font-medium hover:border-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                            onClick={() => navigate(`/orders/${order.id}`)}
                          >
                            <Eye className="h-3.5 w-3.5 text-zinc-700 dark:text-zinc-300" />
                            {t("Details")}
                          </Button>
                        </td>
                      </tr>
                    );
                  })}

              {!isLoading && orders.length === 0 && (
                <tr>
                  <td
                    colSpan={9 + (isRated ? 2 : 0)}
                    className="px-4 py-14 text-center text-sm text-muted-foreground"
                  >
                    {t("No orders found.")}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="flex flex-col gap-2 border-t border-border/60 bg-muted/25 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-xs text-muted-foreground">
              {t("Page {page} of {totalPages} ({total} orders)", {
                page: pagination.page,
                totalPages: pagination.totalPages,
                total: pagination.total,
              })}
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                className="h-8 w-8 rounded-lg p-0"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-8 w-8 rounded-lg p-0"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}