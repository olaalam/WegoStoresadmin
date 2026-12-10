import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useGet } from "@/hooks/useGet";
import { extractApiError } from "@/lib/axios";
import { useI18n } from "@/i18n/I18nProvider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Banknote,
  CalendarDays,
  ChartNoAxesCombined,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  CreditCard,
  Info,
  PackageCheck,
  Percent,
  Truck,
  PackageSearch,
  RotateCcw,
} from "lucide-react";

const PAGE_SIZE = 10;

function getLocalizedName(value, language) {
  if (typeof value === "string") return value;
  if (value && typeof value === "object") {
    return value[language] || value.en || value.ar || "—";
  }
  return "—";
}

function formatNumber(value, language) {
  const number = Number(value);
  return Number.isFinite(number)
    ? new Intl.NumberFormat(language).format(number)
    : "0";
}

function ReportError({ message, error, onRetry }) {
  const { t } = useI18n();
  const detail = error ? extractApiError(error) : "";
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
      <span>
        {t(message)}
        {detail && <span className="ms-1 block text-xs opacity-80 sm:inline">{detail}</span>}
      </span>
      {onRetry && (
        <Button type="button" variant="outline" size="sm" onClick={onRetry}>
          {t("Refresh")}
        </Button>
      )}
    </div>
  );
}

function EmptyState() {
  const { t } = useI18n();
  return (
    <p className="px-4 py-8 text-center text-sm text-muted-foreground">
      {t("No report data found.")}
    </p>
  );
}

export default function Reports() {
  const navigate = useNavigate();
  const { language, isRTL, t } = useI18n();
  const [dateDraft, setDateDraft] = useState({ from: "", to: "" });
  const [filters, setFilters] = useState({});
  const [dateError, setDateError] = useState(false);
  const [categoryId, setCategoryId] = useState("all");
  const [sortBy, setSortBy] = useState("quantity");
  const [sortDirection, setSortDirection] = useState("desc");
  const [page, setPage] = useState(1);
  const [selectedProduct, setSelectedProduct] = useState(null);

  const reportParams = {
    ...(filters.from ? { from: filters.from } : {}),
    ...(filters.to ? { to: filters.to } : {}),
  };
  const productParams = {
    ...reportParams,
    ...(categoryId !== "all" ? { category_id: categoryId } : {}),
    page,
    limit: PAGE_SIZE,
    ...(sortBy === "quantity"
      ? { order_quantity: sortDirection }
      : { order_price: sortDirection }),
  };

  const {
    data: salesResponse,
    isLoading: salesLoading,
    isError: salesError,
    error: salesRequestError,
    refetch: refetchSales,
  } = useGet({
    key: ["reports-sales", filters, language],
    url: "/sub_admin/reports/sales",
    params: reportParams,
  });
  const {
    data: categoriesResponse,
    isLoading: categoriesLoading,
    isError: categoriesError,
    error: categoriesRequestError,
    refetch: refetchCategories,
  } = useGet({
    key: ["report-categories", language],
    url: "/sub_admin/reports/categories",
    params: { lang: language },
  });
  const {
    data: productsResponse,
    isLoading: productsLoading,
    isError: productsError,
    error: productsRequestError,
    refetch: refetchProducts,
  } = useGet({
    key: ["reports-product-sales", productParams, language],
    url: "/sub_admin/reports/sales_product",
    params: productParams,
  });
  const {
    data: paymentResponse,
    isLoading: paymentLoading,
    isError: paymentError,
    error: paymentRequestError,
    refetch: refetchPayments,
  } = useGet({
    key: ["reports-payment-method-sales", filters, language],
    url: "/sub_admin/reports/payment_method_sales",
    params: reportParams,
  });
  const {
    data: variantsResponse,
    isLoading: variantsLoading,
    isError: variantsError,
    error: variantsRequestError,
    refetch: refetchVariants,
  } = useGet({
    key: ["reports-product-variants", selectedProduct?.product_id, filters, language],
    url: selectedProduct
      ? "/sub_admin/reports/sales_product/variants"
      : null,
    params: selectedProduct
      ? { ...reportParams, product_id: selectedProduct.product_id }
      : undefined,
    enabled: Boolean(selectedProduct),
  });

  const categories = categoriesResponse?.data?.categories || [];
  const products = productsResponse?.data?.sales_product || [];
  const pagination = productsResponse?.data?.pagination || {};
  const variants = variantsResponse?.data?.variants || [];
  const sales = salesResponse?.data?.sales || {};
  const paymentSales = paymentResponse?.data?.payment_method_sales || [];
  const totalPages = Math.max(1, Number(pagination.totalPages) || 1);

  const applyFilters = (event) => {
    event.preventDefault();
    if (dateDraft.from && dateDraft.to && dateDraft.from > dateDraft.to) {
      setDateError(true);
      return;
    }

    setDateError(false);
    setFilters({
      ...(dateDraft.from ? { from: dateDraft.from } : {}),
      ...(dateDraft.to ? { to: dateDraft.to } : {}),
    });
    setPage(1);
    setSelectedProduct(null);
  };

  const changeCategory = (value) => {
    setCategoryId(value);
    setPage(1);
    setSelectedProduct(null);
  };

  const totalCards = [
    { label: "Final sales", amount: sales.sum_final_price, icon: CircleDollarSign, primary: true },
    { label: "Sales before discount and tax", amount: sales.sum_price, icon: Banknote },
    { label: "Total discount", amount: sales.sum_discount, icon: Percent },
    { label: "Total tax", amount: sales.sum_tax, icon: PackageCheck },
    { label: "Shipping fees", amount: sales.sum_shiping_price, icon: Truck },
    { label: "Total refunds", amount: sales.total_refund, icon: RotateCcw },
  ];

  return (
    <div className="mx-auto max-w-screen-2xl space-y-8">
      <header className="flex items-start gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-zinc-900 to-zinc-600 text-white shadow-sm shadow-black/15">
          <ChartNoAxesCombined className="h-6 w-6" />
        </div>
        <div className="min-w-0 pt-0.5">
          <p className="text-sm font-semibold text-zinc-600 dark:text-zinc-300">
            {t("Sales reports")}
          </p>
          <h1 className="text-gradient mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
            {t("Reports")}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
            {t("View store sales and product performance")}
          </p>
        </div>
      </header>

      <div className="flex justify-end">
        <Button
          type="button"
          variant="outline"
          onClick={() => navigate("/reports/product-stock")}
        >
          <PackageSearch className="mr-2 h-4 w-4" />
          {t("Product stock report")}
        </Button>
      </div>

      <form
        onSubmit={applyFilters}
        className="grid gap-4 rounded-2xl border bg-card p-4 shadow-sm sm:grid-cols-[1fr_1fr_auto] sm:items-end sm:p-5"
      >
        <div className="flex items-center gap-2 text-sm font-semibold sm:col-span-3">
          <CalendarDays className="h-4 w-4 text-zinc-600 dark:text-zinc-300" />
          <span>{t("Date range")}</span>
        </div>
        <label className="grid gap-2 text-xs font-semibold text-muted-foreground">
          {t("From date")}
          <Input
            type="date"
            className="h-11 bg-background text-sm font-normal text-foreground"
            value={dateDraft.from}
            onChange={(event) =>
              setDateDraft((current) => ({ ...current, from: event.target.value }))
            }
          />
        </label>
        <label className="grid gap-2 text-xs font-semibold text-muted-foreground">
          {t("To date")}
          <Input
            type="date"
            className="h-11 bg-background text-sm font-normal text-foreground"
            value={dateDraft.to}
            onChange={(event) =>
              setDateDraft((current) => ({ ...current, to: event.target.value }))
            }
          />
        </label>
        <Button type="submit" className="h-11 gap-2 sm:min-w-32">
          {t("Apply")}
        </Button>
        {dateError && (
          <p className="text-sm text-destructive sm:col-span-3">
            {t("From date must be on or before the to date.")}
          </p>
        )}
        <p className="flex items-center gap-2 text-xs text-muted-foreground sm:col-span-3">
          <Info className="h-3.5 w-3.5 shrink-0" />
          {t("Exclude canceled, failed, and returned orders")}
        </p>
      </form>

      <section className="space-y-4">
        <div>
          <h2 className="text-gradient text-lg font-semibold tracking-tight">
            {t("Overall sales")}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{t("Sales overview")}</p>
        </div>
        {salesError ? (
          <ReportError
            message="Could not load this report."
            error={salesRequestError}
            onRetry={refetchSales}
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
            {totalCards.map(({ label, amount, icon: Icon, primary }) => (
              <div
                key={label}
                className={`min-w-0 rounded-2xl border p-4 shadow-sm sm:p-5 ${
                  primary
                    ? "border-zinc-700 bg-gradient-to-br from-zinc-950 via-zinc-800 to-zinc-600 text-white shadow-black/15 dark:border-zinc-500"
                    : "border-zinc-200 bg-gradient-to-br from-card via-card to-zinc-100/80 dark:border-zinc-700 dark:from-zinc-900 dark:via-zinc-900 dark:to-zinc-800/70"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <p
                    className={`text-xs font-semibold leading-5 ${
                      primary ? "text-zinc-100" : "text-muted-foreground"
                    }`}
                  >
                    {t(label)}
                  </p>
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      primary
                        ? "bg-white/15 text-white"
                        : "bg-gradient-to-br from-zinc-100 to-zinc-200 text-zinc-700 dark:from-zinc-700 dark:to-zinc-800 dark:text-zinc-200"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                </div>
                <p
                  className={`mt-4 break-words text-2xl font-bold tracking-tight tabular-nums ${
                    primary ? "text-white" : "text-foreground"
                  }`}
                >
                  {salesLoading ? "—" : formatNumber(amount, language)}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-gradient text-lg font-semibold tracking-tight">
              {t("Product sales")}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("Product sales description")}
            </p>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:w-auto">
            <Select
              value={categoryId}
              onValueChange={changeCategory}
              disabled={categoriesLoading || categoriesError}
            >
              <SelectTrigger className="h-10 w-full bg-card sm:w-[200px]">
                <SelectValue placeholder={t("All categories")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("All categories")}</SelectItem>
                {categories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {getLocalizedName(category.name, language)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={`${sortBy}-${sortDirection}`}
              onValueChange={(value) => {
                const [nextSortBy, nextDirection] = value.split("-");
                setSortBy(nextSortBy);
                setSortDirection(nextDirection);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-10 w-full bg-card sm:w-[220px]">
                <SelectValue placeholder={t("Sort by")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="quantity-desc">
                  {t("Quantity sold")} · {t("Descending")}
                </SelectItem>
                <SelectItem value="quantity-asc">
                  {t("Quantity sold")} · {t("Ascending")}
                </SelectItem>
                <SelectItem value="price-desc">
                  {t("Total sales")} · {t("Descending")}
                </SelectItem>
                <SelectItem value="price-asc">
                  {t("Total sales")} · {t("Ascending")}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {categoriesError && (
          <ReportError
            message="Could not load categories."
            error={categoriesRequestError}
            onRetry={refetchCategories}
          />
        )}
        {productsError ? (
          <ReportError
            message="Could not load this report."
            error={productsRequestError}
            onRetry={refetchProducts}
          />
        ) : (
          <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
            <div className="hidden overflow-x-auto sm:block">
              <table className="w-full min-w-[680px] text-sm">
                <thead className="border-b bg-muted/40 text-start text-xs text-muted-foreground">
                  <tr>
                    {["Product", "Category", "Quantity", "Total price", "Variants"].map(
                      (heading) => (
                        <th key={heading} className="px-5 py-4 font-semibold">
                          {t(heading)}
                        </th>
                      )
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {productsLoading ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-12 text-center text-muted-foreground">
                        {t("Loading...")}
                      </td>
                    </tr>
                  ) : products.length === 0 ? (
                    <tr>
                      <td colSpan={5}>
                        <EmptyState />
                      </td>
                    </tr>
                  ) : (
                    products.map((product) => (
                      <tr key={product.product_id} className="transition-colors hover:bg-muted/30">
                        <td className="px-5 py-4 font-medium">
                          {getLocalizedName(product.product_name, language)}
                        </td>
                        <td className="px-5 py-4 text-muted-foreground">
                          {getLocalizedName(product.category_name, language)}
                        </td>
                        <td className="px-5 py-4 tabular-nums">
                          {formatNumber(product.sum_quantity, language)}
                        </td>
                        <td className="px-5 py-4 tabular-nums">
                          {formatNumber(product.sum_price, language)}
                        </td>
                        <td className="px-5 py-4">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              setSelectedProduct((current) =>
                                current?.product_id === product.product_id ? null : product
                              )
                            }
                          >
                            {selectedProduct?.product_id === product.product_id
                              ? t("Hide variants")
                              : t("View variants")}
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div className="divide-y divide-border/70 sm:hidden">
              {productsLoading ? (
                <p className="px-4 py-10 text-center text-sm text-muted-foreground">
                  {t("Loading...")}
                </p>
              ) : products.length === 0 ? (
                <EmptyState />
              ) : (
                products.map((product) => (
                  <article key={product.product_id} className="space-y-4 p-4">
                    <div className="min-w-0">
                      <h3 className="truncate font-semibold">
                        {getLocalizedName(product.product_name, language)}
                      </h3>
                      <p className="mt-1 truncate text-sm text-muted-foreground">
                        {getLocalizedName(product.category_name, language)}
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-xl bg-muted/40 p-3">
                        <p className="text-xs text-muted-foreground">{t("Quantity")}</p>
                        <p className="mt-1 font-semibold tabular-nums">
                          {formatNumber(product.sum_quantity, language)}
                        </p>
                      </div>
                      <div className="rounded-xl bg-muted/40 p-3">
                        <p className="text-xs text-muted-foreground">{t("Total price")}</p>
                        <p className="mt-1 font-semibold tabular-nums">
                          {formatNumber(product.sum_price, language)}
                        </p>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="w-full"
                      onClick={() =>
                        setSelectedProduct((current) =>
                          current?.product_id === product.product_id ? null : product
                        )
                      }
                    >
                      {selectedProduct?.product_id === product.product_id
                        ? t("Hide variants")
                        : t("View variants")}
                    </Button>
                  </article>
                ))
              )}
            </div>
            {selectedProduct && (
              <div className="border-t bg-muted/20 p-4 sm:p-5">
                <h3 className="mb-4 font-semibold">
                  {t("Variants")}: {getLocalizedName(selectedProduct.product_name, language)}
                </h3>
                {variantsError ? (
                  <ReportError
                    message="Could not load product variants."
                    error={variantsRequestError}
                    onRetry={refetchVariants}
                  />
                ) : variantsLoading ? (
                  <p className="text-sm text-muted-foreground">{t("Loading...")}</p>
                ) : variants.length === 0 ? (
                  <p className="text-sm text-muted-foreground">{t("No variants found.")}</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[480px] text-sm">
                      <thead className="text-left text-muted-foreground">
                        <tr>
                          <th className="px-3 py-2">{t("Variants")}</th>
                          <th className="px-3 py-2">{t("Quantity")}</th>
                          <th className="px-3 py-2">{t("Total price")}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {variants.map((variant, index) => (
                          <tr key={`${variant.values?.join("-") || "variant"}-${index}`}>
                            <td className="px-3 py-2">
                              {Array.isArray(variant.values)
                                ? variant.values.join(" · ")
                                : "—"}
                            </td>
                            <td className="px-3 py-2 tabular-nums">
                              {formatNumber(variant.sum_quantity, language)}
                            </td>
                            <td className="px-3 py-2 tabular-nums">
                              {formatNumber(variant.sum_price, language)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
            {totalPages > 1 && (
              <div className="flex flex-col gap-3 border-t px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-sm text-muted-foreground">
                  {t("Page {page} of {totalPages}", { page, totalPages })}
                </span>
                <div className="flex gap-2 sm:justify-end">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="flex-1 sm:flex-none"
                    disabled={page <= 1 || productsLoading}
                    onClick={() => setPage((current) => current - 1)}
                  >
                    {isRTL ? (
                      <ChevronRight className="h-4 w-4" />
                    ) : (
                      <ChevronLeft className="h-4 w-4" />
                    )}
                    {t("Previous")}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="flex-1 sm:flex-none"
                    disabled={page >= totalPages || productsLoading}
                    onClick={() => setPage((current) => current + 1)}
                  >
                    {t("Next")}
                    {isRTL ? (
                      <ChevronLeft className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-gradient text-lg font-semibold tracking-tight">
            {t("Sales by payment method")}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("Payment method sales description")}
          </p>
        </div>
        {paymentError ? (
          <ReportError
            message="Could not load this report."
            error={paymentRequestError}
            onRetry={refetchPayments}
          />
        ) : (
          <div className="overflow-hidden rounded-2xl border bg-card p-3 shadow-sm sm:p-4">
            {paymentLoading ? (
              <p className="px-4 py-10 text-center text-sm text-muted-foreground">
                {t("Loading...")}
              </p>
            ) : paymentSales.length === 0 ? (
              <EmptyState />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {paymentSales.map((item, index) => (
                  <div
                    key={`${item.payment_method_name || "payment"}-${index}`}
                    className="flex min-w-0 items-center gap-3 rounded-xl border bg-muted/20 p-4"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-zinc-200 to-zinc-100 text-zinc-700 dark:from-zinc-700 dark:to-zinc-800 dark:text-zinc-200">
                      <CreditCard className="h-5 w-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        {getLocalizedName(item.payment_method_name, language)}
                      </p>
                      <p className="mt-1 text-lg font-bold tabular-nums">
                        {formatNumber(item.sum_final_price, language)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
