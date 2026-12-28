import { Fragment, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  PackageOpen,
  Search,
  Store,
  Warehouse,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";
import { cn } from "@/lib/utils";

// A null cost means there is no purchase yet
const formatMoney = (value) =>
  value == null
    ? "-"
    : Number(value).toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });

const COST_KEYS = [
  ["averageCost", "Average Cost"],
  ["lastCost", "Last Cost"],
];

function Serials({ serials = [] }) {
  if (!serials.length) return "-";
  return (
    <div className="flex max-h-24 flex-wrap gap-1 overflow-y-auto" dir="ltr">
      {serials.map((serial, index) => {
        const text =
          typeof serial === "object"
            ? (serial.serial ?? serial.serialNumber)
            : serial;
        return (
          <span
            key={`${text}-${index}`}
            className="rounded-md bg-muted px-2 py-0.5 font-mono text-xs"
          >
            {text}
          </span>
        );
      })}
    </div>
  );
}

const LOCATION_TYPES = [
  { value: "warehouses", label: "Warehouses", Icon: Warehouse },
  { value: "branches", label: "Branches", Icon: Store },
];

const PAGE_SIZES = [10, 25, 50];

// Total stock, plus the showed/hidden split for branches
function StockCell({ item, isBranch }) {
  const { t } = useI18n();
  const stock = Number(item.stock ?? 0);
  const showed = Number(item.showedStock ?? 0);
  const share = stock > 0 ? Math.min(100, (showed / stock) * 100) : 0;

  return (
    <div className="min-w-[140px] space-y-1.5">
      <span
        className={cn(
          "inline-block rounded-lg px-2.5 py-0.5 text-sm font-bold tabular-nums",
          stock > 0 ? "bg-muted text-foreground" : "bg-red-500/10 text-red-600"
        )}
      >
        {stock}
      </span>
      {isBranch && (
        <>
          <div className="flex h-1.5 overflow-hidden rounded-full bg-muted">
            <div className="bg-emerald-500" style={{ width: `${share}%` }} />
            {stock > 0 && <div className="flex-1 bg-amber-400" />}
          </div>
          <div className="flex justify-between text-xs tabular-nums">
            <span className="text-emerald-600">
              {t("Showed")} {showed}
            </span>
            <span className="text-amber-600">
              {t("Hidden")} {Number(item.hideStock ?? 0)}
            </span>
          </div>
        </>
      )}
    </div>
  );
}

function Variations({ product, isBranch }) {
  const { t, isRTL } = useI18n();
  const variations = product.productValues ?? [];
  const label = (item) => (isRTL && item?.nameAr) || item?.name;

  if (!variations.length) {
    return (
      <div className="space-y-2">
        <h3 className="text-sm font-semibold">{t("Serials")}</h3>
        <Serials serials={product.serials} />
      </div>
    );
  }

  return (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      {variations.map((variation) => (
        <div
          key={variation.productValueId}
          className="space-y-3 rounded-xl border bg-card p-4"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-wrap gap-1">
              {(variation.attributes ?? []).map((attribute) => (
                <span
                  key={attribute.id}
                  className="rounded-md border px-2 py-0.5 text-xs font-medium"
                >
                  {label(attribute)}: {label(attribute.value)}
                </span>
              ))}
            </div>
            <span className="font-mono text-xs text-muted-foreground" dir="ltr">
              {variation.sku}
            </span>
          </div>

          <StockCell item={variation} isBranch={isBranch} />

          <dl className="grid grid-cols-3 gap-2 border-t pt-3 text-xs">
            {[["price", "Price"], ...COST_KEYS].map(([key, title]) => (
              <div key={key}>
                <dt className="text-muted-foreground">{t(title)}</dt>
                <dd className="text-sm font-semibold tabular-nums">
                  {formatMoney(variation[key])}
                </dd>
              </div>
            ))}
          </dl>

          {product.hasSerial && <Serials serials={variation.serials} />}
        </div>
      ))}
    </div>
  );
}

function ProductRows({ product, isBranch, isOpen, onToggle }) {
  const { t } = useI18n();
  const count = product.productValues?.length ?? 0;
  const canExpand = count > 0 || product.hasSerial;

  return (
    <Fragment>
      <tr className="border-t transition-colors hover:bg-muted/40">
        <td className="px-4 py-3">
          <p className="font-semibold">{product.name}</p>
          <p className="font-mono text-xs text-muted-foreground" dir="ltr">
            {[product.code, product.scanCode].filter(Boolean).join(" · ")}
          </p>
        </td>
        <td className="px-4 py-3">
          <StockCell item={product} isBranch={isBranch} />
        </td>
        {COST_KEYS.map(([key]) => (
          <td key={key} className="px-4 py-3 font-medium tabular-nums">
            {formatMoney(product[key])}
          </td>
        ))}
        <td className="px-4 py-3 text-end">
          {canExpand && (
            <Button
              variant="ghost"
              size="sm"
              aria-expanded={isOpen}
              onClick={onToggle}
              className="gap-1.5 rounded-lg text-muted-foreground"
            >
              {count > 0 ? `${count} ${t("Variations")}` : t("Serials")}
              <ChevronDown
                className={cn(
                  "h-4 w-4 transition-transform",
                  isOpen && "rotate-180"
                )}
              />
            </Button>
          )}
        </td>
      </tr>
      {isOpen && (
        <tr className="bg-muted/30">
          <td colSpan={5} className="p-4">
            <Variations product={product} isBranch={isBranch} />
          </td>
        </tr>
      )}
    </Fragment>
  );
}

// type is "warehouses" or "branches"
export default function LocationStock({ type: propType }) {
  const { id: paramId, type: paramType } = useParams();
  const navigate = useNavigate();
  const { t, isRTL } = useI18n();

  const [selectedType, setSelectedType] = useState(
    propType || paramType || "warehouses"
  );
  const [selectedId, setSelectedId] = useState(paramId || "");

  const activeType = propType || paramType || selectedType;
  const isLockedLocation = Boolean((propType || paramType) && paramId);

  const { data: locationsListData } = useGet({
    key: ["location-stock-options", activeType],
    url: `/sub_admin/${activeType}`,
    params: { page: 1, limit: 100 },
    enabled: !isLockedLocation,
  });

  const locationOptions = useMemo(
    () => locationsListData?.data?.items ?? [],
    [locationsListData]
  );

  const activeId =
    paramId ||
    (locationOptions.some((opt) => String(opt.id) === String(selectedId))
      ? selectedId
      : locationOptions[0]?.id
        ? String(locationOptions[0].id)
        : "");

  const isBranch = activeType === "branches";

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [openRow, setOpenRow] = useState("");
  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize: Number(localStorage.getItem("tablePageSize")) || 10,
  });

  // Wait until typing stops before searching
  useEffect(() => {
    const timer = setTimeout(() => {
      const next = searchInput.trim();
      if (next === search) return;
      setSearch(next);
      setPagination((prev) => ({ ...prev, pageIndex: 0 }));
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput, search]);

  const { data, isLoading, isError } = useGet({
    key: ["location-stock", activeType, activeId],
    url: `/sub_admin/${activeType}/${activeId}/stock`,
    params: {
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
      ...(search && { search }),
    },
    enabled: Boolean(activeType && activeId),
  });

  // Used only for the location name in the title
  const { data: locationData } = useGet({
    key: [activeType, activeId],
    url: `/sub_admin/${activeType}/${activeId}`,
    enabled: Boolean(activeType && activeId),
  });
  const location = locationData?.data?.item ?? locationData?.data;

  const items = data?.data?.items ?? [];
  const total = data?.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / pagination.pageSize));
  const locationName = (isRTL && location?.nameAr) || location?.name;

  const goToPage = (pageIndex) => {
    setPagination((prev) => ({ ...prev, pageIndex }));
    setOpenRow("");
  };

  const changeType = (type) => {
    setSelectedType(type);
    setSelectedId("");
    goToPage(0);
  };

  const HeaderIcon = isBranch ? Store : Warehouse;

  return (
    <div className="space-y-4">
      <header className="space-y-4 rounded-2xl border bg-card p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            size="icon"
            aria-label={t("Back")}
            onClick={() =>
              navigate(activeType === "branches" ? "/branch" : "/warehouses")
            }
          >
            <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
          </Button>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <HeaderIcon className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-xl font-bold">
              {locationName || t("Stock")}
            </h1>
            <p className="text-sm text-muted-foreground">
              {total} {t("Products")}
            </p>
          </div>

          {!isLockedLocation && (
            <div className="inline-flex rounded-xl border bg-muted/40 p-1">
              {LOCATION_TYPES.map(({ value, label, Icon }) => (
                <Button
                  key={value}
                  type="button"
                  size="sm"
                  variant={activeType === value ? "default" : "ghost"}
                  aria-pressed={activeType === value}
                  className="gap-1.5 rounded-lg"
                  // The route fixes the type when it names one
                  disabled={Boolean(propType || paramType)}
                  onClick={() => changeType(value)}
                >
                  <Icon className="h-4 w-4" />
                  {t(label)}
                </Button>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          {!isLockedLocation && (
            <Select
              value={activeId}
              onValueChange={(nextId) => {
                setSelectedId(nextId);
                goToPage(0);
              }}
              disabled={locationOptions.length === 0}
            >
              <SelectTrigger className="bg-background sm:w-64">
                <SelectValue placeholder={t("Select location")} />
              </SelectTrigger>
              <SelectContent>
                {locationOptions.map((opt) => (
                  <SelectItem key={opt.id} value={String(opt.id)}>
                    {(isRTL && opt.nameAr) || opt.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <div className="relative flex-1">
            <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t("Search by name, code or scan code")}
              className="ps-9"
            />
          </div>
        </div>
      </header>

      <section className="overflow-hidden rounded-2xl border bg-card shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-start text-sm">
            <thead className="bg-muted/60 text-xs uppercase text-muted-foreground">
              <tr>
                {["Product", "Stock", "Average Cost", "Last Cost", ""].map(
                  (title) => (
                    <th
                      key={title || "actions"}
                      className="px-4 py-3 text-start font-semibold"
                    >
                      {title && t(title)}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody>
              {isLoading &&
                [1, 2, 3, 4].map((row) => (
                  <tr key={row} className="border-t">
                    <td colSpan={5} className="px-4 py-4">
                      <div className="h-8 animate-pulse rounded-lg bg-muted" />
                    </td>
                  </tr>
                ))}

              {!isLoading &&
                items.map((product) => (
                  <ProductRows
                    key={product.productId}
                    product={product}
                    isBranch={isBranch}
                    isOpen={openRow === product.productId}
                    onToggle={() =>
                      setOpenRow((current) =>
                        current === product.productId ? "" : product.productId
                      )
                    }
                  />
                ))}

              {!isLoading && !items.length && (
                <tr>
                  <td colSpan={5} className="px-4 py-14 text-center">
                    <PackageOpen className="mx-auto mb-2 h-8 w-8 text-muted-foreground" />
                    <p
                      role={isError ? "alert" : undefined}
                      className={cn(
                        "text-sm text-muted-foreground",
                        isError && "text-destructive"
                      )}
                    >
                      {isError
                        ? t("Could not load the stock.")
                        : !activeId
                          ? t("Select location")
                          : search
                            ? t("No products match your search.")
                            : t("No stock here yet.")}
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 text-sm text-muted-foreground">
          <label className="flex items-center gap-2">
            {t("Rows per page")}
            <select
              value={pagination.pageSize}
              onChange={(e) => {
                const pageSize = Number(e.target.value);
                localStorage.setItem("tablePageSize", String(pageSize));
                setPagination({ pageIndex: 0, pageSize });
                setOpenRow("");
              }}
              className="rounded-md border bg-background px-2 py-1 text-foreground"
            >
              {[...new Set([...PAGE_SIZES, pagination.pageSize])]
                .sort((a, b) => a - b)
                .map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
            </select>
          </label>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              aria-label={t("Previous")}
              disabled={pagination.pageIndex === 0}
              onClick={() => goToPage(pagination.pageIndex - 1)}
            >
              <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
            </Button>
            <span className="tabular-nums">
              {pagination.pageIndex + 1} / {pageCount}
            </span>
            <Button
              variant="outline"
              size="icon"
              aria-label={t("Next")}
              disabled={pagination.pageIndex + 1 >= pageCount}
              onClick={() => goToPage(pagination.pageIndex + 1)}
            >
              <ChevronRight className="h-4 w-4 rtl:rotate-180" />
            </Button>
          </div>
        </footer>
      </section>
    </div>
  );
}