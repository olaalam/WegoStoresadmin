import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  Loader2,
  LogOut,
  Upload,
  Wallet,
  Languages,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useGet } from "@/hooks/useGet";
import { useMutation } from "@/hooks/useMutation";
import useAuthStore from "@/store/useAuthStore";
import { extractApiError } from "@/lib/axios";
import { toast } from "sonner";
import { useI18n } from "@/i18n/I18nProvider";

const OTHER_PAYMENT_METHODS = [
  "cash",
  "paymob",
  "fawry",
  "gedia",
  "geidea",
  "kashier",
];
const NONE = "__none__";

function formatPrice(value) {
  const amount = Number(value);
  return Number.isFinite(amount) ? `${amount.toFixed(2)} EGP` : "—";
}

export default function UpgradePackage() {
  const { language, setLanguage, t } = useI18n();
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
    key: ["upgrade-package", language],
    url: "/sub_admin/packages",
    params: { lang: language },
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
        toast.error(t("Choose a payment method"));
        return;
      }
      if (!receipt || !receipt.type.startsWith("image/")) {
        toast.error(t("Upload an image receipt"));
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
    <main dir={language === "ar" ? "rtl" : "ltr"} className="min-h-screen bg-gradient-to-br from-zinc-100 via-white to-zinc-200 px-4 py-10 text-zinc-950 dark:from-zinc-950 dark:via-zinc-900 dark:to-black dark:text-zinc-100 sm:px-6">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-2">
          {!blockedToUpgrade ? (
            <Button
              type="button"
              variant="ghost"
              className="gap-2"
              onClick={() => navigate("/home")}
            >
              <ArrowLeft className="h-4 w-4" />
              {t("Back to admin")}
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
            {t("Sign out")}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setLanguage(language === "en" ? "ar" : "en")}
            aria-label={t("Switch language")}
          >
            <Languages className="h-4 w-4" />
            {language === "en" ? "العربية" : t("English")}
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
                    ? t("Upgrade required to continue")
                    : t("Upgrade your package")}
                </h1>
                <p className="mt-2 text-sm text-zinc-300">
                  {blockedToUpgrade
                    ? t("Your order limit has been reached and the grace period has expired. Upgrade your package to restore access.")
                    : upgrade
                      ? t("Your store has reached its package order limit. Choose the next package to continue growing.")
                      : t("Review the next package available for your store.")}
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-6 p-6 sm:p-8">
            {isLoading ? (
              <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                {t("Loading package options...")}
              </div>
            ) : isError ? (
              <div className="space-y-4 py-6 text-center">
                <p className="text-sm text-destructive">
                  {t(extractApiError(packageError, "Could not load upgrade options."))}
                </p>
                <Button variant="outline" onClick={() => refetch()}>
                  {t("Try again")}
                </Button>
              </div>
            ) : !packageDetails ? (
              <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-5 text-sm text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
                {t("No higher package is available for this store.")}
              </div>
            ) : (
              <>
                <div className="rounded-xl border border-zinc-200 bg-gradient-to-br from-zinc-50 to-zinc-200/80 p-5 dark:border-zinc-700 dark:from-zinc-800 dark:to-zinc-950">
                  <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    {t("Next available package")}
                  </p>
                  <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
                    <h2 className="text-xl font-bold">
                      {packageDetails.names?.[language] || packageDetails.name}
                    </h2>
                    <span className="text-2xl font-extrabold">
                      {formatPrice(packageDetails.price)}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {t("Includes {from}–{to} orders", {
                      from: packageDetails.orders_from ?? 0,
                      to: packageDetails.orders_to ?? t("unlimited"),
                    })}
                  </p>
                </div>

                {createdOrder ? (
                  <div className="rounded-xl border border-zinc-300 bg-zinc-100 p-5 dark:border-zinc-600 dark:bg-zinc-800">
                    <h2 className="font-semibold">{t("Package order submitted")}</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {t("Status")}:{" "}
                      <span className="capitalize">
                        {t(
                          createdOrder.status === "faild"
                            ? "Failed"
                            : createdOrder.status.charAt(0).toUpperCase() +
                                createdOrder.status.slice(1)
                        )}
                      </span>
                    </p>
                    {createdOrder.status === "pending" && (
                      <p className="mt-2 text-sm text-muted-foreground">
                        {t("Your receipt is waiting for review. Access is restored after the package order is approved.")}
                      </p>
                    )}
                    {createdOrder.status === "faild" && (
                      <p className="mt-2 text-sm text-muted-foreground">
                        {t("This payment method was recorded without a receipt. The API marks this order as failed and does not start an online checkout.")}
                      </p>
                    )}
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-5">
                    <fieldset className="space-y-3">
                      <legend className="text-sm font-semibold">
                        {t("Payment method")}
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
                            {t("Manual payment with receipt")}
                          </span>
                          <span className="mt-1 block text-xs text-muted-foreground">
                            {t("Select one of the active payment methods and upload its receipt.")}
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
                            {t("Other payment method")}
                          </span>
                          <span className="mt-1 block text-xs text-muted-foreground">
                            {t("Record a payment method without a manual receipt. The API records this order as failed and does not start an online checkout.")}
                          </span>
                        </span>
                      </label>
                    </fieldset>

                    {paymentMode === "manual" ? (
                      <div className="grid gap-4 sm:grid-cols-2">
                        <label className="space-y-2 text-sm font-medium">
                          {t("Central payment method")}
                          <Select
                            value={paymentMethodId || undefined}
                            onValueChange={(value) =>
                              setPaymentMethodId(value === NONE ? "" : value)
                            }
                            required
                          >
                            <SelectTrigger className="h-10 w-full bg-background">
                              <SelectValue
                                placeholder={t("Choose a payment method")}
                              />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value={NONE} disabled>
                                {t("Choose a payment method")}
                              </SelectItem>
                            {paymentMethods.map((method) => (
                              <SelectItem key={method.id} value={method.id}>
                                {method.name}
                              </SelectItem>
                            ))}
                            </SelectContent>
                          </Select>
                        </label>

                        <label className="space-y-2 text-sm font-medium">
                          {t("Receipt image")}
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
                        {t("Payment method")}
                        <Select
                          value={paymentMethod}
                          onValueChange={setPaymentMethod}
                        >
                          <SelectTrigger className="h-10 w-full bg-background">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                          {OTHER_PAYMENT_METHODS.map((method) => (
                            <SelectItem key={method} value={method}>
                              {method}
                            </SelectItem>
                          ))}
                          </SelectContent>
                        </Select>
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
                        <Loader2 className="me-2 h-4 w-4 animate-spin" />
                      )}
                      {t("Submit package order")}
                    </Button>
                    {paymentMode === "manual" && paymentMethods.length === 0 && (
                      <p className="text-xs text-muted-foreground">
                        {t("No active central payment methods are currently available.")}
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
