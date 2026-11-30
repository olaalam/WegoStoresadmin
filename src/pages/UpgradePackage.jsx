import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  Loader2,
  LogOut,
  Upload,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGet } from "@/hooks/useGet";
import { useMutation } from "@/hooks/useMutation";
import useAuthStore from "@/store/useAuthStore";
import { extractApiError } from "@/lib/axios";
import { toast } from "sonner";

const LANG = "en";
const OTHER_PAYMENT_METHODS = [
  "cash",
  "paymob",
  "fawry",
  "gedia",
  "geidea",
  "kashier",
];

function formatPrice(value) {
  const amount = Number(value);
  return Number.isFinite(amount) ? `${amount.toFixed(2)} EGP` : "—";
}

export default function UpgradePackage() {
  const navigate = useNavigate();
  const setLogout = useAuthStore((state) => state.setLogout);
  const upgrade = useAuthStore((state) => state.upgrade);
  const blockedToUpgrade = useAuthStore((state) => state.blockedToUpgrade);
  const [paymentMode, setPaymentMode] = useState("manual");
  const [paymentMethodId, setPaymentMethodId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [receipt, setReceipt] = useState(null);
  const [createdOrder, setCreatedOrder] = useState(null);

  const {
    data: packageData,
    error: packageError,
    isLoading,
    isError,
    refetch,
  } = useGet({
    key: ["upgrade-package"],
    url: "/sub_admin/packages",
    params: { lang: LANG },
  });

  const createOrderMutation = useMutation({
    url: "/sub_admin/packages/order",
    method: "post",
    successMessage: "Package order created",
    errorMessage: "Could not create package order",
    onSuccess: (response) => {
      setCreatedOrder(response?.data?.user_order || null);
    },
  });

  const packageDetails = packageData?.data?.package;
  const paymentMethods = packageData?.data?.payment_methods || [];

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!packageDetails) return;

    if (paymentMode === "manual") {
      if (!paymentMethodId) {
        toast.error("Choose a payment method");
        return;
      }
      if (!receipt || !receipt.type.startsWith("image/")) {
        toast.error("Upload an image receipt");
        return;
      }

      const formData = new FormData();
      formData.append("payment_method_id", paymentMethodId);
      formData.append("receipt", receipt);
      createOrderMutation.mutate(formData);
      return;
    }

    createOrderMutation.mutate({
      payment_method_id: null,
      payment_method: paymentMethod,
    });
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-zinc-100 via-white to-zinc-200 px-4 py-10 text-zinc-950 dark:from-zinc-950 dark:via-zinc-900 dark:to-black dark:text-zinc-100 sm:px-6">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center justify-between">
          {!blockedToUpgrade ? (
            <Button
              type="button"
              variant="ghost"
              className="gap-2"
              onClick={() => navigate("/home")}
            >
              <ArrowLeft className="h-4 w-4" />
              Back to admin
            </Button>
          ) : (
            <span />
          )}
          <Button
            type="button"
            variant="ghost"
            className="gap-2"
            onClick={() => {
              setLogout();
              navigate("/login", { replace: true });
            }}
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </Button>
        </div>

        <section className="overflow-hidden rounded-2xl border border-zinc-300 bg-white shadow-lg dark:border-zinc-700 dark:bg-zinc-900">
          <div className="bg-gradient-to-r from-zinc-700 via-zinc-900 to-black p-6 text-white sm:p-8">
            <div className="flex items-start gap-4">
              <div className="rounded-xl border border-white/20 bg-white/10 p-3">
                {blockedToUpgrade ? (
                  <AlertTriangle className="h-6 w-6" />
                ) : (
                  <Wallet className="h-6 w-6" />
                )}
              </div>
              <div>
                <h1 className="text-2xl font-bold">
                  {blockedToUpgrade
                    ? "Upgrade required to continue"
                    : "Upgrade your package"}
                </h1>
                <p className="mt-2 text-sm text-zinc-300">
                  {blockedToUpgrade
                    ? "Your order limit has been reached and the grace period has expired. Upgrade your package to restore access."
                    : upgrade
                      ? "Your store has reached its package order limit. Choose the next package to continue growing."
                      : "Review the next package available for your store."}
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-6 p-6 sm:p-8">
            {isLoading ? (
              <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading package options...
              </div>
            ) : isError ? (
              <div className="space-y-4 py-6 text-center">
                <p className="text-sm text-destructive">
                  {extractApiError(packageError, "Could not load upgrade options.")}
                </p>
                <Button variant="outline" onClick={() => refetch()}>
                  Try again
                </Button>
              </div>
            ) : !packageDetails ? (
              <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-5 text-sm text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
                No higher package is available for this store.
              </div>
            ) : (
              <>
                <div className="rounded-xl border border-zinc-200 bg-gradient-to-br from-zinc-50 to-zinc-200/80 p-5 dark:border-zinc-700 dark:from-zinc-800 dark:to-zinc-950">
                  <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Next available package
                  </p>
                  <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
                    <h2 className="text-xl font-bold">
                      {packageDetails.names?.[LANG] || packageDetails.name}
                    </h2>
                    <span className="text-2xl font-extrabold">
                      {formatPrice(packageDetails.price)}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Includes {packageDetails.orders_from ?? 0}–
                    {packageDetails.orders_to ?? "unlimited"} orders
                  </p>
                </div>

                {createdOrder ? (
                  <div className="rounded-xl border border-zinc-300 bg-zinc-100 p-5 dark:border-zinc-600 dark:bg-zinc-800">
                    <h2 className="font-semibold">Package order submitted</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Status: <span className="capitalize">{createdOrder.status}</span>
                    </p>
                    {createdOrder.status === "pending" && (
                      <p className="mt-2 text-sm text-muted-foreground">
                        Your receipt is waiting for review. Access is restored
                        after the package order is approved.
                      </p>
                    )}
                    {createdOrder.status === "faild" && (
                      <p className="mt-2 text-sm text-muted-foreground">
                        This payment method was recorded without a receipt. The
                        API marks this order as failed and does not start an
                        online checkout.
                      </p>
                    )}
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-5">
                    <fieldset className="space-y-3">
                      <legend className="text-sm font-semibold">
                        Payment method
                      </legend>
                      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-4 hover:bg-muted/40">
                        <input
                          type="radio"
                          name="payment-mode"
                          value="manual"
                          checked={paymentMode === "manual"}
                          onChange={() => setPaymentMode("manual")}
                          className="mt-1 accent-zinc-900"
                        />
                        <span>
                          <span className="block text-sm font-medium">
                            Manual payment with receipt
                          </span>
                          <span className="mt-1 block text-xs text-muted-foreground">
                            Select one of the active payment methods and upload
                            its receipt.
                          </span>
                        </span>
                      </label>
                      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-4 hover:bg-muted/40">
                        <input
                          type="radio"
                          name="payment-mode"
                          value="other"
                          checked={paymentMode === "other"}
                          onChange={() => setPaymentMode("other")}
                          className="mt-1 accent-zinc-900"
                        />
                        <span>
                          <span className="block text-sm font-medium">
                            Other payment method
                          </span>
                          <span className="mt-1 block text-xs text-muted-foreground">
                            Record a payment method without a manual receipt.
                            The API records this order as failed and does not
                            start an online checkout.
                          </span>
                        </span>
                      </label>
                    </fieldset>

                    {paymentMode === "manual" ? (
                      <div className="grid gap-4 sm:grid-cols-2">
                        <label className="space-y-2 text-sm font-medium">
                          Central payment method
                          <select
                            value={paymentMethodId}
                            onChange={(event) =>
                              setPaymentMethodId(event.target.value)
                            }
                            required
                            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                          >
                            <option value="" disabled>
                              Choose a payment method
                            </option>
                            {paymentMethods.map((method) => (
                              <option key={method.id} value={method.id}>
                                {method.name}
                              </option>
                            ))}
                          </select>
                        </label>

                        <label className="space-y-2 text-sm font-medium">
                          Receipt image
                          <span className="flex h-10 items-center gap-2 rounded-md border border-input bg-background px-3 text-sm font-normal">
                            <Upload className="h-4 w-4 text-muted-foreground" />
                            <input
                              type="file"
                              accept="image/*"
                              required
                              onChange={(event) =>
                                setReceipt(event.target.files?.[0] || null)
                              }
                              className="min-w-0 flex-1 text-xs"
                            />
                          </span>
                        </label>
                      </div>
                    ) : (
                      <label className="block space-y-2 text-sm font-medium">
                        Payment method
                        <select
                          value={paymentMethod}
                          onChange={(event) => setPaymentMethod(event.target.value)}
                          className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                        >
                          {OTHER_PAYMENT_METHODS.map((method) => (
                            <option key={method} value={method}>
                              {method}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}

                    <Button
                      type="submit"
                      disabled={
                        createOrderMutation.isPending ||
                        (paymentMode === "manual" && paymentMethods.length === 0)
                      }
                      className="w-full bg-gradient-to-r from-zinc-700 via-zinc-900 to-black text-white hover:from-zinc-800 hover:via-black"
                    >
                      {createOrderMutation.isPending && (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      )}
                      Submit package order
                    </Button>
                    {paymentMode === "manual" && paymentMethods.length === 0 && (
                      <p className="text-xs text-muted-foreground">
                        No active central payment methods are currently available.
                      </p>
                    )}
                  </form>
                )}
              </>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
