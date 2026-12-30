import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Boxes,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Package,
  PackageOpen,
  PackageX,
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
    <div className="min-w-0 space-y-1.5">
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
          <div className="flex justify-between text-xs tabular-nums flex-wrap gap-2">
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
    <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-3">
      {variations.map((variation) => {
        const attributes = variation.attributes ?? [];
        const title = attributes
          .map((attribute) => label(attribute.value))
          .filter(Boolean)
          .join(" / ");

        return (
          <article
            key={variation.productValueId}
            className="flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-xs"
          >
            <div className="space-y-1">
              <h4 className="break-words text-sm font-bold">
                {title || variation.sku || "-"}
              </h4>
              {variation.sku && (
                <p className="font-mono text-xs text-muted-foreground" dir="ltr">
                  {variation.sku}
                </p>
              )}
            </div>

            {attributes.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {attributes.map((attribute) => (
                  <span
                    key={attribute.id}
                    className="rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground"
                  >
                    {label(attribute)}: {label(attribute.value)}
                  </span>
                ))}
              </div>
            )}

            <StockCell item={variation} isBranch={isBranch} />

            <dl className="mt-auto grid grid-cols-3 gap-2 rounded-xl bg-muted/50 p-3 text-xs">
              {[["price", "Price"], ...COST_KEYS].map(([key, heading]) => (
                <div key={key} className="min-w-0">
                  <dt className="text-muted-foreground">{t(heading)}</dt>
                  <dd className="truncate text-sm font-semibold tabular-nums">
                    {formatMoney(variation[key])}
                  </dd>
                </div>
              ))}
            </dl>

            {product.hasSerial && <Serials serials={variation.serials} />}
          </article>
        );
      })}
    </div>
  );
}

// One column layout shared by the list header and every product row
const ROW_GRID =
  "md:grid md:grid-cols-[minmax(0,2fr)_minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)_9rem] md:items-center md:gap-4";

function ProductRow({ product, isBranch, isOpen, onToggle }) {
  const { t } = useI18n();
  const count = product.productValues?.length ?? 0;
  const canExpand = count > 0 || product.hasSerial;
  const codes = [product.code, product.scanCode].filter(Boolean).join(" · ");

  return (
    <li
      className={cn(
        "overflow-hidden rounded-2xl border bg-card shadow-xs transition-shadow hover:shadow-md",
        isOpen && "shadow-md"
      )}
    >
      <div className={cn("flex flex-col gap-3 p-4", ROW_GRID)}>
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted text-sm font-bold uppercase"
          >
            {String(product.name ?? "?").trim().charAt(0)}
          </span>
          <div className="min-w-0">
            <p className="break-words font-semibold">{product.name}</p>
            {codes && (
              <p className="truncate font-mono text-xs text-muted-foreground" dir="ltr">
                {codes}
              </p>
            )}
          </div>
        </div>

        <div className="min-w-0">
          <p className="mb-1 text-xs text-muted-foreground md:sr-only">{t("Stock")}</p>
          <StockCell item={product} isBranch={isBranch} />
        </div>

        <dl className="grid grid-cols-2 gap-3 md:contents">
          {COST_KEYS.map(([key, heading]) => (
            <div key={key} className="min-w-0">
              <dt className="text-xs text-muted-foreground md:sr-only">{t(heading)}</dt>
              <dd className="truncate font-semibold tabular-nums">
                {formatMoney(product[key])}
              </dd>
            </div>
          ))}
        </dl>

        <div className="md:justify-self-end">
          {canExpand && (
            <Button
              type="button"
              variant={isOpen ? "default" : "outline"}
              size="sm"
              aria-expanded={isOpen}
              onClick={onToggle}
              className="w-full gap-1.5 rounded-xl md:w-auto"
            >
              {count > 0 ? `${count} ${t("Variations")}` : t("Serials")}
              <ChevronDown
                className={cn("h-4 w-4 transition-transform", isOpen && "rotate-180")}
              />
            </Button>
          )}
        </div>
      </div>

      {isOpen && (
        <div className="border-t bg-muted/30 p-3 sm:p-4">
          <Variations product={product} isBranch={isBranch} />
        </div>
      )}
    </li>
  );
}

function SummaryCard({ title, value, Icon, danger }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border bg-card p-4 shadow-xs">
      <span
        className={cn(
          "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
          danger ? "bg-red-500/10 text-red-600" : "bg-muted text-foreground"
        )}
      >
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{title}</p>
        <p className="text-2xl font-bold tabular-nums">{value}</p>
      </div>
    </div>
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

  const pageUnits = items.reduce((sum, item) => sum + Number(item.stock ?? 0), 0);
  const pageOutOfStock = items.filter((item) => Number(item.stock ?? 0) <= 0).length;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-4">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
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
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-zinc-950 to-zinc-700 text-white shadow-sm">
            <HeaderIcon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-bold">
              {locationName || t("Stock")}
            </h1>
            <p className="text-sm text-muted-foreground">{t("Location stock")}</p>
          </div>
        </div>

        {!isLockedLocation && (
          <div className="grid grid-cols-2 rounded-2xl border bg-muted/50 p-1 sm:inline-grid">
            {LOCATION_TYPES.map(({ value, label, Icon }) => (
              <Button
                key={value}
                type="button"
                size="sm"
                variant={activeType === value ? "default" : "ghost"}
                aria-pressed={activeType === value}
                className="gap-1.5 rounded-xl"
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
      </header>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <SummaryCard title={t("Products")} value={total} Icon={Package} />
        <SummaryCard title={t("Units on this page")} value={pageUnits} Icon={Boxes} />
        <SummaryCard
          title={t("Out of stock on this page")}
          value={pageOutOfStock}
          Icon={PackageX}
          danger={pageOutOfStock > 0}
        />
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border bg-card p-3 shadow-xs sm:flex-row">
        {!isLockedLocation && (
          <Select
            value={activeId}
            onValueChange={(nextId) => {
              setSelectedId(nextId);
              goToPage(0);
            }}
            disabled={locationOptions.length === 0}
          >
            <SelectTrigger
              aria-label={t("Select location")}
              className="w-full bg-background sm:w-64"
            >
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
            aria-label={t("Search by name, code or scan code")}
            className="ps-9"
          />
        </div>
      </div>

      <section className="space-y-2">
        <div
          aria-hidden="true"
          className={cn(
            "hidden px-4 text-xs font-semibold uppercase text-muted-foreground",
            ROW_GRID
          )}
        >
          <span>{t("Product")}</span>
          <span>{t("Stock")}</span>
          <span>{t("Average Cost")}</span>
          <span>{t("Last Cost")}</span>
          <span />
        </div>

        {isLoading &&
          [1, 2, 3, 4].map((row) => (
            <div key={row} className="h-20 animate-pulse rounded-2xl bg-muted" />
          ))}

        {!isLoading && items.length > 0 && (
          <ul className="space-y-2">
            {items.map((product) => (
              <ProductRow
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
          </ul>
        )}

        {!isLoading && !items.length && (
          <div className="rounded-2xl border border-dashed bg-card px-4 py-14 text-center">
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
          </div>
        )}
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card px-4 py-3 shadow-xs text-sm text-muted-foreground">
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
    </div>
  );
}
