import { useState } from "react";
import { ArrowLeft, Loader2, PackageSearch } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";

const ALL = "__all__";

export default function ProductStockReport() {
  const navigate = useNavigate();
  const { t, language } = useI18n();
  const [categoryId, setCategoryId] = useState(ALL);
  const [productId, setProductId] = useState(ALL);
  const [page, setPage] = useState(1);
  const limit = 10;

  const listsQuery = useGet({
    key: ["product-stock-lists", language, categoryId],
    url: "/sub_admin/reports/product_stock/lists",
    params: {
      lang: language,
      ...(categoryId !== ALL ? { category_id: categoryId } : {}),
    },
  });
  const reportQuery = useGet({
    key: [
      "product-stock-report",
      language,
      categoryId,
      productId,
      page,
      limit,
    ],
    url: "/sub_admin/reports/product_stock",
    params: {
      lang: language,
      page,
      limit,
      ...(categoryId !== ALL ? { category_id: categoryId } : {}),
      ...(productId !== ALL ? { product_id: productId } : {}),
    },
  });

  const categories = listsQuery.data?.data?.categories || [];
  const products = listsQuery.data?.data?.products || [];
  const rows = reportQuery.data?.data?.products_stock || [];
  const pagination = reportQuery.data?.data?.pagination || {};
  const totalPages = Math.max(1, Number(pagination.totalPages) || 1);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate("/reports")}
          aria-label="Back to reports"
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="rounded-xl bg-muted p-3">
          <PackageSearch className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {t("Product Stock Report")}
          </h1>
          <p className="text-sm text-muted-foreground">
            {t("Review inventory from lowest to highest stock.")}
          </p>
        </div>
      </div>

      <div className="grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-2">
        <Select
          value={categoryId}
          onValueChange={(value) => {
            setCategoryId(value);
            setProductId(ALL);
            setPage(1);
          }}
        >
          <SelectTrigger>
            <SelectValue placeholder={t("All categories")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t("All categories")}</SelectItem>
            {categories.map((category) => (
              <SelectItem key={category.id} value={category.id}>
                {category.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={productId}
          onValueChange={(value) => {
            setProductId(value);
            setPage(1);
          }}
        >
          <SelectTrigger>
            <SelectValue placeholder={t("All products")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t("All products")}</SelectItem>
            {products.map((product) => (
              <SelectItem key={product.id} value={product.id}>
                {product.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="overflow-hidden rounded-xl border bg-card">
        {reportQuery.isLoading ? (
          <div className="flex h-48 items-center justify-center">
            <Loader2 className="h-7 w-7 animate-spin" />
          </div>
        ) : reportQuery.isError ? (
          <div className="flex h-48 flex-col items-center justify-center gap-3">
            <p className="text-sm text-destructive">
              {t("Could not load product stock.")}
            </p>
            <Button variant="outline" onClick={() => reportQuery.refetch()}>
              {t("Try again")}
            </Button>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("Product / Variant")}</TableHead>
                <TableHead className="text-end">{t("Stock")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>{row.name}</TableCell>
                  <TableCell className="text-end font-semibold tabular-nums">
                    {row.stock}
                  </TableCell>
                </TableRow>
              ))}
              {rows.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={2}
                    className="h-32 text-center text-muted-foreground"
                  >
                    {t("No stock records found.")}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground flex-wrap gap-2">
          <span>
            {t("Page")}{" "}{pagination.page || page}{" "}{t("of")}{" "}{totalPages}
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
            >
              {t("Previous")}
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() =>
                setPage((current) => Math.min(totalPages, current + 1))
              }
            >
              {t("Next")}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
