import { Fragment, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Package,
} from "lucide-react";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  EmptyState,
  formatNumber,
  getLocalizedName,
  ReportDateFilter,
  ReportError,
  ReportPageHeader,
} from "./reportUtils";

const PAGE_SIZE = 10;

function ProductVariants({ product, reportParams, language }) {
  const { t } = useI18n();
  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
  } = useGet({
    key: [
      "reports-product-variants",
      product.product_id,
      reportParams,
      language,
    ],
    url: "/sub_admin/reports/sales_product/variants",
    params: {
      ...reportParams,
      product_id: product.product_id,
    },
  });
  const variants = data?.data?.variants || [];

  return (
    <div className="border-t bg-muted/20 p-4 sm:p-5">
      <h3 className="mb-4 font-semibold">
        {t("Variants")}:{" "}
        {getLocalizedName(product.product_name, language)}
      </h3>
      {isError ? (
        <ReportError
          message="Could not load product variants."
          error={error}
          onRetry={refetch}
        />
      ) : isLoading ? (
        <p className="text-sm text-muted-foreground">{t("Loading...")}</p>
      ) : variants.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {t("No variants found.")}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] text-sm">
            <thead className="text-start text-muted-foreground">
              <tr>
                <th className="px-3 py-2">{t("Variants")}</th>
                <th className="px-3 py-2">{t("Quantity")}</th>
                <th className="px-3 py-2">{t("Total price")}</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {variants.map((variant, index) => (
                <tr
                  key={`${variant.values?.join("-") || "variant"}-${index}`}
                >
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
  );
}

export default function ProductSalesReport() {
  const { language, isRTL, t } = useI18n();
  const [filters, setFilters] = useState({});
  const [categoryId, setCategoryId] = useState("all");
  const [sortBy, setSortBy] = useState("quantity");
  const [sortDirection, setSortDirection] = useState("desc");
  const [page, setPage] = useState(1);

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
  const categories = categoriesResponse?.data?.categories || [];
  const products = productsResponse?.data?.sales_product || [];
  const pagination = productsResponse?.data?.pagination || {};
  const totalPages = Math.max(1, Number(pagination.totalPages) || 1);

  const applyFilters = (nextFilters) => {
    setFilters(nextFilters);
    setPage(1);
  };

  const changeCategory = (value) => {
    setCategoryId(value);
    setPage(1);
  };

  return (
    <div className="mx-auto max-w-screen-2xl space-y-8">
      <ReportPageHeader
        title="Product sales"
        description="Product sales description"
        icon={Package}
      />
      <ReportDateFilter onApply={applyFilters} />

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
                  {["Product", "Category", "Quantity", "Total price"].map(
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
                    <td
                      colSpan={4}
                      className="px-5 py-12 text-center text-muted-foreground"
                    >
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
                    <Fragment key={product.product_id}>
                      <tr className="transition-colors hover:bg-muted/30">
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
                      </tr>
                      <tr>
                        <td colSpan={4} className="p-0">
                          <ProductVariants
                            product={product}
                            reportParams={reportParams}
                            language={language}
                          />
                        </td>
                      </tr>
                    </Fragment>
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
                      <p className="text-xs text-muted-foreground">
                        {t("Quantity")}
                      </p>
                      <p className="mt-1 font-semibold tabular-nums">
                        {formatNumber(product.sum_quantity, language)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-muted/40 p-3">
                      <p className="text-xs text-muted-foreground">
                        {t("Total price")}
                      </p>
                      <p className="mt-1 font-semibold tabular-nums">
                        {formatNumber(product.sum_price, language)}
                      </p>
                    </div>
                  </div>
                  <ProductVariants
                    product={product}
                    reportParams={reportParams}
                    language={language}
                  />
                </article>
              ))
            )}
          </div>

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
    </div>
  );
}
