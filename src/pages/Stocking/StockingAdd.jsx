import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useGet } from "@/hooks/useGet";
import { useMutation } from "@/hooks/useMutation";
import { useI18n } from "@/i18n/I18nProvider";
import { TYPES, useLocations } from "../Transfer/transferUtils";
import StockingLine from "./StockingLine";
import {
  countedQty,
  difference,
  getAdjustment,
  toPayloadLine,
  toRows,
  validateRow,
} from "./stockingUtils";

const SELECT_CLASS =
  "h-10 w-full rounded-md border border-input bg-background px-3 text-sm";

export default function StockingAdd() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { lists, label } = useLocations();

  const [setup, setSetup] = useState({
    type: "full",
    locationType: "branch",
    locationId: "",
    productIds: [],
  });
  const [preview, setPreview] = useState(null);
  const [rows, setRows] = useState([]);
  const [display, setDisplay] = useState({ showedStock: "", hideStock: "" });
  const [supplierId, setSupplierId] = useState("");
  const [filter, setFilter] = useState("");
  const [onlyDifferences, setOnlyDifferences] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [stale, setStale] = useState(false);
  const [productSearch, setProductSearch] = useState("");

  const isBranch = setup.locationType === "branch";
  const isPartial = setup.type === "partial";
  // Display numbers are only for a full count of a branch
  const needsDisplay = isBranch && !isPartial;

  const { data: productsData } = useGet({
    key: ["products", "options"],
    url: "/sub_admin/products",
    params: { page: 1, limit: 100 },
    enabled: isPartial,
  });
  const { data: suppliersData } = useGet({
    key: ["suppliers", "options"],
    url: "/sub_admin/suppliers",
    params: { page: 1, limit: 100 },
  });

  const location = {
    branchId: isBranch ? setup.locationId : null,
    warehouseId: isBranch ? null : setup.locationId,
  };

  // Changing the setup makes the current preview invalid
  const changeSetup = (changes) => {
    setSetup((prev) => ({ ...prev, ...changes }));
    setPreview(null);
    setRows([]);
    setSubmitted(false);
    setStale(false);
    setSupplierId("");
  };

  const previewMutation = useMutation({
    url: "/sub_admin/stocking/preview",
    errorMessage: "Could not preview the stock",
    onSuccess: (response) => {
      const result = response?.data ?? response;
      setPreview(result);
      // Keeps entered counts when previewing again after a 409
      setRows((previous) => toRows(result.lines ?? [], previous));
      setDisplay({
        showedStock: String(result.location?.showedStock ?? ""),
        hideStock: String(result.location?.hideStock ?? ""),
      });
      setStale(false);
    },
  });

  const confirmMutation = useMutation({
    url: "/sub_admin/stocking",
    successMessage: "Stocking saved",
    onSuccess: (response) => {
      [
        "stocking",
        "location-stock",
        "wasted-products",
        "warehouses",
        "branches",
        "suppliers",
        "products",
      ].forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }));
      const record = response?.data?.item ?? response?.data;
      navigate(record?.id ? `/stocking/${record.id}` : "/stocking");
    },
    onError: (error) => {
      if (error?.response?.status === 409) setStale(true);
    },
  });

  const runPreview = () =>
    previewMutation.mutate({
      type: setup.type,
      ...location,
      ...(isPartial && { productIds: setup.productIds }),
    });

  const totalCounted = rows.reduce((sum, row) => sum + countedQty(row), 0);
  const displaySum =
    Number(display.showedStock) + Number(display.hideStock);
  const displayInvalid =
    needsDisplay &&
    (display.showedStock === "" ||
      display.hideStock === "" ||
      Number(display.showedStock) < 0 ||
      Number(display.hideStock) < 0 ||
      displaySum !== totalCounted);
  const needsSupplier = rows.some((row) => getAdjustment(row) === "purchase");
  const invalidCount = rows.filter(validateRow).length;

  const confirm = () => {
    setSubmitted(true);
    if (invalidCount || displayInvalid || (needsSupplier && !supplierId)) return;
    if (!window.confirm(t("Save this count? It cannot be edited or deleted.")))
      return;

    confirmMutation.mutate({
      type: setup.type,
      ...location,
      ...(needsDisplay && {
        showedStock: Number(display.showedStock),
        hideStock: Number(display.hideStock),
      }),
      supplierId: needsSupplier ? supplierId : null,
      // Every preview line is sent back, including unchanged ones
      lines: rows.map(toPayloadLine),
    });
  };

  const updateRow = (key, changes) =>
    setRows((prev) =>
      prev.map((row) => (row.key === key ? { ...row, ...changes } : row))
    );

  const products = (productsData?.data?.items ?? []).filter((product) =>
    `${product.name} ${product.nameAr ?? ""} ${product.code ?? ""}`
      .toLowerCase()
      .includes(productSearch.trim().toLowerCase())
  );

  // Filtering only hides rows; all of them are still saved
  const visibleRows = rows.filter(
    (row) =>
      (!onlyDifferences || difference(row) !== 0) &&
      row.name.toLowerCase().includes(filter.trim().toLowerCase())
  );

  const canPreview =
    setup.locationId && (!isPartial || setup.productIds.length > 0);

  return (
    <div className="space-y-4">
      <Button variant="outline" onClick={() => navigate("/stocking")}>
        <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
        {t("Back")}
      </Button>

      <section className="space-y-4 rounded-2xl border bg-card p-5">
        <h1 className="text-xl font-bold">{t("New Stocking")}</h1>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="type">{t("Count Type")}</Label>
            <select
              id="type"
              className={SELECT_CLASS}
              value={setup.type}
              onChange={(e) =>
                changeSetup({ type: e.target.value, productIds: [] })
              }
            >
              <option value="full">{t("Full")}</option>
              <option value="partial">{t("Partial")}</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="locationType">{t("Location Type")}</Label>
            <select
              id="locationType"
              className={SELECT_CLASS}
              value={setup.locationType}
              onChange={(e) =>
                changeSetup({ locationType: e.target.value, locationId: "" })
              }
            >
              {TYPES.map((o) => (
                <option key={o.value} value={o.value}>
                  {t(o.label)}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="locationId">{t("Location")}</Label>
            <select
              id="locationId"
              className={SELECT_CLASS}
              value={setup.locationId}
              onChange={(e) => changeSetup({ locationId: e.target.value })}
            >
              <option value="">{t("Select location")}</option>
              {lists[setup.locationType].map((item) => (
                <option key={item.id} value={item.id}>
                  {label(item)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {isPartial && (
          <div className="space-y-2">
            <Label>
              {t("Products")} ({setup.productIds.length})
            </Label>
            <Input
              value={productSearch}
              onChange={(e) => setProductSearch(e.target.value)}
              placeholder={t("Search products...")}
            />
            <div className="grid max-h-48 grid-cols-1 gap-1 overflow-y-auto rounded-xl border p-2 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((product) => (
                <label
                  key={product.id}
                  className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted"
                >
                  <input
                    type="checkbox"
                    checked={setup.productIds.includes(product.id)}
                    onChange={(e) =>
                      changeSetup({
                        productIds: e.target.checked
                          ? [...setup.productIds, product.id]
                          : setup.productIds.filter((id) => id !== product.id),
                      })
                    }
                  />
                  {label(product)}
                </label>
              ))}
            </div>
          </div>
        )}

        <Button
          onClick={runPreview}
          disabled={!canPreview || previewMutation.isPending}
        >
          {previewMutation.isPending && (
            <Loader2 className="h-4 w-4 animate-spin" />
          )}
          {t(preview ? "Preview again" : "Preview")}
        </Button>
      </section>

      {stale && (
        <div
          role="alert"
          className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm"
        >
          {t(
            "Stock changed. Preview again: your entries are kept, so check the counts."
          )}
        </div>
      )}

      {preview && (
        <>
          <section className="space-y-3 rounded-2xl border bg-card p-4">
            <div className="flex flex-wrap items-center gap-3">
              <Input
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder={t("Filter lines by product name")}
                className="max-w-xs"
              />
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={onlyDifferences}
                  onChange={(e) => setOnlyDifferences(e.target.checked)}
                />
                {t("Only differences")}
              </label>
              <span className="ms-auto text-sm text-muted-foreground">
                {visibleRows.length} / {rows.length}
              </span>
            </div>

            {visibleRows.map((row) => (
              <StockingLine
                key={row.key}
                row={row}
                error={submitted ? validateRow(row) : ""}
                onChange={(changes) => updateRow(row.key, changes)}
              />
            ))}
            {!rows.length && (
              <p className="py-6 text-center text-sm text-muted-foreground">
                {t("No products at this location.")}
              </p>
            )}
          </section>

          <section className="space-y-4 rounded-2xl border bg-card p-5">
            <p className="font-semibold">
              {t("Total counted")}: {totalCounted}
            </p>

            {needsDisplay && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {[
                  ["showedStock", "Showed Stock"],
                  ["hideStock", "Hidden Stock"],
                ].map(([key, title]) => (
                  <div key={key} className="space-y-1.5">
                    <Label htmlFor={key}>{t(title)}</Label>
                    <Input
                      id={key}
                      type="number"
                      min="0"
                      step="any"
                      value={display[key]}
                      onChange={(e) =>
                        setDisplay((prev) => ({
                          ...prev,
                          [key]: e.target.value,
                        }))
                      }
                    />
                  </div>
                ))}
                {displayInvalid && (
                  <p className="text-xs text-destructive sm:col-span-2">
                    {t("Showed plus hidden must equal the total counted")} (
                    {displaySum} / {totalCounted})
                  </p>
                )}
              </div>
            )}

            {needsSupplier && (
              <div className="space-y-1.5 md:w-1/2">
                <Label htmlFor="supplierId">
                  {t("Supplier")} <span className="text-destructive">*</span>
                </Label>
                <select
                  id="supplierId"
                  className={SELECT_CLASS}
                  value={supplierId}
                  onChange={(e) => setSupplierId(e.target.value)}
                >
                  <option value="">{t("Select supplier")}</option>
                  {(suppliersData?.data?.items ?? [])
                    .filter((s) => s.status !== "inactive")
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                </select>
                {submitted && !supplierId && (
                  <p className="text-xs text-destructive">
                    {t("This field is required")}
                  </p>
                )}
              </div>
            )}

            {submitted && invalidCount > 0 && (
              <p className="text-sm text-destructive">
                {t("Lines that need attention")}: {invalidCount}
              </p>
            )}

            <Button
              onClick={confirm}
              disabled={!rows.length || stale || confirmMutation.isPending}
              className="w-full sm:w-48"
            >
              {confirmMutation.isPending && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}
              {t("Confirm Stocking")}
            </Button>
          </section>
        </>
      )}
    </div>
  );
}