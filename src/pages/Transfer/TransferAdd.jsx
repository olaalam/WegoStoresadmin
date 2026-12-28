import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Controller, useFieldArray, useWatch } from "react-hook-form";
import {
  ArrowRight,
  Check,
  Package,
  Plus,
  Search,
  Store,
  Trash2,
  Warehouse,
} from "lucide-react";
import AddPage from "@/components/AddPage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";
import {
  API_URL,
  PATHS,
  TYPES,
  getDestinations,
  serialText,
  useLocations,
} from "./transferUtils";

const INITIAL_DATA = {
  fromType: "warehouse",
  fromId: "",
  toType: "branch",
  toId: "",
  reason: "",
  lines: [],
};

const SELECT_CLASS =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50";

const lineKey = (line) => `${line.productId}:${line.productValueId ?? ""}`;

function ErrorText({ error }) {
  const { t } = useI18n();
  if (!error?.message) return null;
  return (
    <p className="text-xs font-medium text-destructive">{t(error.message)}</p>
  );
}

// Searches the source's stock and lists what can be added
function ProductPicker({ type, id, added, onAdd }) {
  const { t, isRTL } = useI18n();
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setSearch(input.trim()), 400);
    return () => clearTimeout(timer);
  }, [input]);

  const { data, isLoading } = useGet({
    key: ["location-stock", type, id],
    url: `/sub_admin/${PATHS[type]}/${id}/stock`,
    params: { page: 1, limit: 20, ...(search && { search }) },
    enabled: Boolean(id),
  });

  const label = (item) => (isRTL && item?.nameAr) || item?.name;

  // One choice per variation, or the product itself when it has none
  const choices = (data?.data?.items ?? []).flatMap((product) => {
    const variations = product.productValues?.length
      ? product.productValues
      : [null];
    return variations.map((variation) => {
      const source = variation ?? product;
      return {
        productId: product.productId,
        productValueId: variation?.productValueId ?? null,
        name: product.name,
        variationName: (variation?.attributes ?? [])
          .map((a) => `${label(a)}: ${label(a.value)}`)
          .join(" / "),
        attributes: variation?.attributes ?? [],
        hasSerial: Boolean(product.hasSerial),
        available: Number(source.stock ?? 0),
        serialOptions: (source.serials ?? []).map(serialText),
      };
    });
  });

  if (!id) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed bg-muted/20 px-4 py-8 text-center">
        <Package className="mb-2 h-8 w-8 text-muted-foreground/50" />
        <p className="text-sm text-muted-foreground">
          {t("Select a source to see its products.")}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          // Enter must not submit the transfer
          onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
          placeholder={t("Search by name, code or scan code")}
          className="h-10 rounded-lg ps-9"
        />
      </div>

      <div className="max-h-72 divide-y overflow-y-auto rounded-xl border bg-background">
        {choices.map((choice) => {
          const isAdded = added.has(lineKey(choice));
          const isOutOfStock = !choice.available;

          return (
            <button
              key={lineKey(choice)}
              type="button"
              disabled={isOutOfStock || isAdded}
              onClick={() =>
                onAdd({
                  ...choice,
                  quantity: choice.hasSerial ? 0 : 1,
                  serials: [],
                })
              }
              className="flex w-full items-center justify-between gap-3 px-4 py-3 text-start text-sm transition-colors hover:bg-muted/50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <div className="min-w-0">
                <p className="truncate font-semibold text-foreground">
                  {choice.name}
                </p>
                {choice.variationName && (
                  <p className="truncate text-xs text-muted-foreground">
                    {choice.variationName}
                  </p>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-2.5">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-medium tabular-nums ${
                    isOutOfStock
                      ? "bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400"
                      : "bg-muted text-foreground"
                  }`}
                >
                  {choice.available}
                </span>
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-lg border ${
                    isAdded
                      ? "border-emerald-200 bg-emerald-50 text-emerald-600 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-400"
                      : "bg-background text-muted-foreground"
                  }`}
                >
                  {isAdded ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Plus className="h-3.5 w-3.5" />
                  )}
                </span>
              </div>
            </button>
          );
        })}

        {!choices.length && (
          <p className="p-6 text-center text-sm text-muted-foreground">
            {isLoading ? t("Loading...") : t("No products found.")}
          </p>
        )}
      </div>
    </div>
  );
}

function TransferFields({ form }) {
  const { t } = useI18n();
  const { lists, label } = useLocations();
  const {
    control,
    register,
    setValue,
    formState: { errors },
  } = form;
  const [fromType, fromId, toType, watchedLines] = useWatch({
    control,
    name: ["fromType", "fromId", "toType", "lines"],
  });
  const { fields, append, remove, replace } = useFieldArray({
    control,
    name: "lines",
    rules: {
      validate: (value) => value.length > 0 || "Add at least one product",
    },
  });

  const sources = lists[fromType];
  const destinations = getDestinations(lists, fromType, fromId, toType);

  const totalUnits = (watchedLines ?? []).reduce(
    (sum, line) =>
      sum +
      (line?.hasSerial
        ? line.serials?.length ?? 0
        : Number(line?.quantity) || 0),
    0
  );

  // A new source makes the chosen destination and products invalid
  const resetSource = () => {
    setValue("toId", "");
    replace([]);
  };

  const locationSelect = (name, items, disabled, onChange) => (
    <select
      id={name}
      disabled={disabled}
      className={SELECT_CLASS}
      {...register(name, { required: "This field is required", onChange })}
    >
      <option value="">{t("Select location")}</option>
      {items.map((item) => (
        <option key={item.id} value={item.id}>
          {label(item)}
        </option>
      ))}
    </select>
  );

  const typeSelect = (name, onChange) => (
    <select
      aria-label={t(name === "fromType" ? "From Type" : "To Type")}
      className={SELECT_CLASS}
      {...register(name, { onChange })}
    >
      {TYPES.map((option) => (
        <option key={option.value} value={option.value}>
          {t(option.label)}
        </option>
      ))}
    </select>
  );

  const FromIcon = fromType === "warehouse" ? Warehouse : Store;
  const ToIcon = toType === "warehouse" ? Warehouse : Store;

  return (
    <div className="space-y-6">
      {/* Route Selection */}
      <div className="relative grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-3 rounded-2xl border bg-muted/20 p-5">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-blue-200 bg-blue-50 text-blue-600 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-400">
              <FromIcon className="h-4 w-4" />
            </div>
            <Label htmlFor="fromId" className="text-sm font-semibold">
              {t("From")}
            </Label>
          </div>
          {typeSelect("fromType", () => {
            setValue("fromId", "");
            resetSource();
          })}
          {locationSelect("fromId", sources, false, resetSource)}
          <ErrorText error={errors.fromId} />
        </div>

        <div className="hidden md:flex md:items-center md:justify-center md:absolute md:left-1/2 md:top-1/2 md:z-10 md:-translate-x-1/2 md:-translate-y-1/2">
          <div className="flex h-9 w-9 items-center justify-center rounded-full border bg-background shadow-sm">
            <ArrowRight className="h-4 w-4 text-primary rtl:rotate-180" />
          </div>
        </div>

        <div className="space-y-3 rounded-2xl border bg-muted/20 p-5">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-violet-200 bg-violet-50 text-violet-600 dark:border-violet-900/50 dark:bg-violet-950/40 dark:text-violet-400">
              <ToIcon className="h-4 w-4" />
            </div>
            <Label htmlFor="toId" className="text-sm font-semibold">
              {t("To")}
            </Label>
          </div>
          {typeSelect("toType", () => setValue("toId", ""))}
          {locationSelect("toId", destinations, !fromId)}
          <ErrorText error={errors.toId} />
          {fromId && !destinations.length && (
            <p className="text-xs text-amber-600 dark:text-amber-400">
              {t("No allowed destination for this source.")}
            </p>
          )}
        </div>
      </div>

      {/* Reason */}
      <div className="space-y-2 rounded-2xl border bg-card p-5">
        <Label htmlFor="reason" className="text-sm font-semibold">
          {t("Reason")} <span className="text-destructive">*</span>
        </Label>
        <textarea
          id="reason"
          rows={2}
          placeholder={t("Enter the reason for this transfer...")}
          className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          {...register("reason", {
            validate: (v) => !!v.trim() || "This field is required",
          })}
        />
        <ErrorText error={errors.reason} />
      </div>

      {/* Products Section */}
      <div className="space-y-4 rounded-2xl border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
          <div className="flex items-center gap-2">
            <Package className="h-4 w-4 text-primary" />
            <h3 className="text-sm font-semibold">{t("Products")}</h3>
          </div>
          {fields.length > 0 && (
            <div className="flex items-center gap-2 text-xs">
              <span className="rounded-full bg-muted px-2.5 py-0.5 font-medium tabular-nums">
                {fields.length} {t(fields.length === 1 ? "product" : "products")}
              </span>
              <span className="rounded-full bg-primary/10 px-2.5 py-0.5 font-semibold text-primary tabular-nums">
                {totalUnits} {t("units")}
              </span>
            </div>
          )}
        </div>

        <ProductPicker
          key={`${fromType}-${fromId}`}
          type={fromType}
          id={fromId}
          added={new Set(fields.map(lineKey))}
          onAdd={append}
        />
        <ErrorText error={errors.lines?.root ?? errors.lines} />

        {fields.length > 0 && (
          <div className="space-y-3 pt-2">
            {fields.map((line, index) => (
              <div
                key={line.id}
                className="space-y-3 rounded-xl border bg-muted/20 p-4 transition-colors hover:border-primary/30"
              >
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="font-semibold text-foreground">
                      {line.name}
                    </p>
                    {line.variationName && (
                      <p className="text-xs text-muted-foreground">
                        {line.variationName}
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {t("Available")}:{" "}
                      <span className="font-medium text-foreground">
                        {line.available}
                      </span>
                    </p>
                  </div>

                  {!line.hasSerial && (
                    <div className="w-28 space-y-1">
                      <Label className="text-[11px] text-muted-foreground">
                        {t("Quantity")}
                      </Label>
                      <Input
                        type="number"
                        step="any"
                        aria-label={t("Quantity")}
                        className="h-9 rounded-lg tabular-nums"
                        {...register(`lines.${index}.quantity`, {
                          valueAsNumber: true,
                          validate: (v) =>
                            (v > 0 && v <= line.available) ||
                            "Enter a quantity within the available stock",
                        })}
                      />
                    </div>
                  )}

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={t("Remove")}
                    onClick={() => remove(index)}
                    className="mt-4 h-9 w-9 shrink-0 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
                <ErrorText error={errors.lines?.[index]?.quantity} />

                {line.hasSerial && (
                  <Controller
                    name={`lines.${index}.serials`}
                    control={control}
                    rules={{
                      validate: (v) =>
                        v?.length > 0 || "Select at least one serial",
                    }}
                    render={({
                      field: { value = [], onChange },
                      fieldState,
                    }) => (
                      <div className="space-y-2 border-t pt-3">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-medium text-muted-foreground">
                            {t("Select Serials")}
                          </p>
                          <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary tabular-nums">
                            {t("Quantity")}: {value.length}
                          </span>
                        </div>
                        <div
                          className="flex max-h-36 flex-wrap gap-2 overflow-y-auto"
                          dir="ltr"
                        >
                          {line.serialOptions.map((serial) => (
                            <label
                              key={serial}
                              className="flex cursor-pointer items-center gap-1.5 rounded-lg border bg-background px-2.5 py-1.5 font-mono text-xs transition-colors hover:bg-muted/50 has-[:checked]:border-primary has-[:checked]:bg-primary/5 has-[:checked]:text-primary"
                            >
                              <input
                                type="checkbox"
                                className="accent-primary"
                                checked={value.includes(serial)}
                                onChange={(e) =>
                                  onChange(
                                    e.target.checked
                                      ? [...value, serial]
                                      : value.filter((s) => s !== serial)
                                  )
                                }
                              />
                              {serial}
                            </label>
                          ))}
                        </div>
                        <ErrorText error={fieldState.error} />
                      </div>
                    )}
                  />
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const transformPayload = (values) => ({
  fromType: values.fromType,
  fromId: values.fromId,
  toType: values.toType,
  toId: values.toId,
  reason: values.reason.trim(),
  lines: values.lines.map((line) => ({
    productId: line.productId,
    ...(line.productValueId && { productValueId: line.productValueId }),
    quantity: line.hasSerial ? line.serials.length : line.quantity,
    attributes: line.attributes,
    serials: line.hasSerial ? line.serials : [],
  })),
});

export default function TransferAdd() {
  const navigate = useNavigate();

  return (
    <AddPage
      title="Transfer"
      apiUrl={API_URL}
      queryKey={["transfers", "location-stock", "warehouses", "products"]}
      method="POST"
      initialData={INITIAL_DATA}
      transformPayload={transformPayload}
      onSuccessAction={() => navigate("/transfers")}
    >
      {(form) => <TransferFields form={form} />}
    </AddPage>
  );
}