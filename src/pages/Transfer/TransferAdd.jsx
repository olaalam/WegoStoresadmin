import { useNavigate } from "react-router-dom";
import { Controller, useFieldArray, useWatch } from "react-hook-form";
import { Trash2 } from "lucide-react";
import AddPage from "@/components/AddPage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/i18n/I18nProvider";
import {
  API_URL,
  TYPES,
  getDestinations,
  lineKey,
  useLocations,
} from "./transferUtils";
import ProductPicker from "@/pages/Waste/ProductPicker";

const INITIAL_DATA = {
  fromType: "warehouse",
  fromId: "",
  toType: "branch",
  toId: "",
  reason: "",
  lines: [],
};

const SELECT_CLASS =
  "h-10 w-full rounded-md border border-input bg-background px-3 text-sm disabled:opacity-50";

function ErrorText({ error }) {
  const { t } = useI18n();
  if (!error?.message) return null;
  return <p className="text-xs text-destructive">{t(error.message)}</p>;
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
  const [fromType, fromId, toType] = useWatch({
    control,
    name: ["fromType", "fromId", "toType"],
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

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-2 rounded-xl border p-4">
          <Label htmlFor="fromId">{t("From")}</Label>
          {typeSelect("fromType", () => {
            setValue("fromId", "");
            resetSource();
          })}
          {locationSelect("fromId", sources, false, resetSource)}
          <ErrorText error={errors.fromId} />
        </div>
        <div className="space-y-2 rounded-xl border p-4">
          <Label htmlFor="toId">{t("To")}</Label>
          {typeSelect("toType", () => setValue("toId", ""))}
          {locationSelect("toId", destinations, !fromId)}
          <ErrorText error={errors.toId} />
          {fromId && !destinations.length && (
            <p className="text-xs text-muted-foreground">
              {t("No allowed destination for this source.")}
            </p>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="reason">
          {t("Reason")} <span className="text-destructive">*</span>
        </Label>
        <textarea
          id="reason"
          rows={2}
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          {...register("reason", {
            validate: (v) => !!v.trim() || "This field is required",
          })}
        />
        <ErrorText error={errors.reason} />
      </div>

      <div className="space-y-3">
        <h3 className="text-sm font-semibold">{t("Products")}</h3>
        <ProductPicker
          key={`${fromType}-${fromId}`}
          type={fromType}
          id={fromId}
          added={new Set(fields.map(lineKey))}
          onAdd={append}
        />
        <ErrorText error={errors.lines?.root ?? errors.lines} />

        {fields.map((line, index) => (
          <div key={line.id} className="space-y-3 rounded-xl border p-4">
            <div className="flex items-start gap-3">
              <div className="flex-1">
                <p className="font-semibold">{line.name}</p>
                <p className="text-xs text-muted-foreground">
                  {line.variationName}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t("Available")}: {line.available}
                </p>
              </div>

              {!line.hasSerial && (
                <div className="w-28 space-y-1">
                  <Input
                    type="number"
                    step="any"
                    aria-label={t("Quantity")}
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
              >
                <Trash2 className="h-4 w-4 text-destructive" />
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
                render={({ field: { value = [], onChange }, fieldState }) => (
                  <div className="space-y-2">
                    <p className="text-xs font-medium">
                      {t("Quantity")}: {value.length}
                    </p>
                    <div className="flex max-h-32 flex-wrap gap-2 overflow-y-auto">
                      {line.serialOptions.map((serial) => (
                        <label
                          key={serial}
                          className="flex cursor-pointer items-center gap-1.5 rounded-md border px-2 py-1 font-mono text-xs has-[:checked]:bg-muted"
                        >
                          <input
                            type="checkbox"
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