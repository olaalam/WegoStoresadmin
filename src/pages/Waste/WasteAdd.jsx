import { useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Controller, useWatch } from "react-hook-form";
import AddPage from "@/components/AddPage";
import LoadingSpinner from "@/components/LoadingSpinner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";
import { PATHS, TYPES, lineKey, serialText, useLocations } from "../Transfer/transferUtils";
import ProductPicker from "./ProductPicker";

const API_URL = "/sub_admin/wasted-products";
const QUERY_KEY = "wasted-products";

const SELECT_CLASS =
  "h-10 w-full rounded-md border border-input bg-background px-3 text-sm disabled:opacity-50";

function ErrorText({ error }) {
  const { t } = useI18n();
  if (!error?.message) return null;
  return <p className="text-xs text-destructive">{t(error.message)}</p>;
}

// Stock and serials for the chosen product. While editing, what this record
// already wasted counts as available again
function useAvailability(item, locationType, locationId, record) {
  const isSaved =
    record &&
    item &&
    lineKey(item) === lineKey(record) &&
    locationId === (record.warehouseId ?? record.branchId);

  const { data } = useGet({
    key: ["location-stock", locationType, locationId, "waste"],
    url: `/sub_admin/${PATHS[locationType]}/${locationId}/stock`,
    params: { page: 1, limit: 100, search: item?.name },
    enabled: Boolean(item?.name && locationId),
  });

  const product = data?.data?.items?.find((p) => p.productId === item?.productId);
  const source = item?.productValueId
    ? product?.productValues?.find(
        (v) => v.productValueId === item.productValueId
      )
    : product;

  const stock = source?.stock ?? item?.available;
  const current = source?.serials?.map(serialText) ?? item?.serialOptions ?? [];
  const saved = isSaved ? (record.serials ?? []).map(serialText) : [];

  return {
    hasSerial: Boolean(product?.hasSerial ?? item?.hasSerial),
    available:
      stock == null
        ? undefined
        : Number(stock) + (isSaved ? Number(record.quantity) : 0),
    serialOptions: [...new Set([...saved, ...current])],
  };
}

function WasteFields({ form, record }) {
  const { t } = useI18n();
  const { lists, label } = useLocations();
  const {
    control,
    register,
    setValue,
    formState: { errors },
  } = form;
  const [locationType, locationId, item] = useWatch({
    control,
    name: ["locationType", "locationId", "item"],
  });
  const { hasSerial, available, serialOptions } = useAvailability(
    item,
    locationType,
    locationId,
    record
  );

  // Location and product are fixed on a waste created by stocking
  const locked = Boolean(record?.stockingId);

  const clearProduct = () => {
    setValue("item", null);
    setValue("serials", []);
    setValue("quantity", 1);
  };

  return (
    <div className="space-y-6">
      {locked && (
        <p className="rounded-lg border bg-muted/50 p-3 text-sm text-muted-foreground">
          {t(
            "Created by stocking. Only the quantity, serials and note can change."
          )}
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="locationType">{t("Location Type")}</Label>
          <select
            id="locationType"
            disabled={locked}
            className={SELECT_CLASS}
            value={locationType}
            onChange={(e) => {
              setValue("locationType", e.target.value);
              setValue("locationId", "");
              clearProduct();
            }}
          >
            {TYPES.map((option) => (
              <option key={option.value} value={option.value}>
                {t(option.label)}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="locationId">
            {t("Location")} <span className="text-destructive">*</span>
          </Label>
          <Controller
            name="locationId"
            control={control}
            rules={{ required: "This field is required" }}
            render={({ field }) => (
              <select
                id="locationId"
                {...field}
                disabled={locked}
                className={SELECT_CLASS}
                onChange={(e) => {
                  field.onChange(e.target.value);
                  clearProduct();
                }}
              >
                <option value="">{t("Select location")}</option>
                {lists[locationType].map((location) => (
                  <option key={location.id} value={location.id}>
                    {label(location)}
                  </option>
                ))}
              </select>
            )}
          />
          <ErrorText error={errors.locationId} />
        </div>
      </div>

      <Controller
        name="item"
        control={control}
        rules={{ validate: (v) => !!v || "Select a product" }}
        render={({ field, fieldState }) => (
          <div className="space-y-2">
            <Label>
              {t("Product")} <span className="text-destructive">*</span>
            </Label>
            {field.value && (
              <div className="rounded-xl border bg-muted/40 p-3 text-sm">
                <p className="font-semibold">{field.value.name}</p>
                <p className="text-xs text-muted-foreground">
                  {field.value.variationName}
                </p>
                {available != null && (
                  <p className="text-xs text-muted-foreground">
                    {t("Available")}: {available}
                  </p>
                )}
              </div>
            )}
            {!locked && (
              <ProductPicker
                key={`${locationType}-${locationId}`}
                type={locationType}
                id={locationId}
                added={new Set(field.value ? [lineKey(field.value)] : [])}
                onAdd={(choice) => {
                  field.onChange(choice);
                  setValue("serials", []);
                  setValue("quantity", 1);
                }}
              />
            )}
            <ErrorText error={fieldState.error} />
          </div>
        )}
      />

      {item && !hasSerial && (
        <div className="space-y-2 md:w-1/2">
          <Label htmlFor="quantity">
            {t("Quantity")} <span className="text-destructive">*</span>
          </Label>
          <Input
            id="quantity"
            type="number"
            step="any"
            {...register("quantity", {
              valueAsNumber: true,
              validate: (v) =>
                hasSerial ||
                (v > 0 && (available == null || v <= available)) ||
                "Enter a quantity within the available stock",
            })}
          />
          <ErrorText error={errors.quantity} />
        </div>
      )}

      {item && hasSerial && (
        <Controller
          name="serials"
          control={control}
          rules={{
            validate: (v) =>
              !hasSerial || v?.length > 0 || "Select at least one serial",
          }}
          render={({ field: { value = [], onChange }, fieldState }) => (
            <fieldset className="space-y-2">
              <legend className="mb-2 text-sm font-medium">
                {t("Serials")} ({value.length})
              </legend>
              <div className="flex max-h-40 flex-wrap gap-2 overflow-y-auto">
                {serialOptions.map((serial) => (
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
            </fieldset>
          )}
        />
      )}

      <div className="space-y-2">
        <Label htmlFor="note">{t("Note")}</Label>
        <textarea
          id="note"
          rows={3}
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          {...register("note")}
        />
      </div>
    </div>
  );
}

export default function WasteAdd() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, isRTL } = useI18n();
  const isEdit = Boolean(id);

  const { data, isLoading, isError } = useGet({
    key: [QUERY_KEY, id],
    url: `${API_URL}/${id}`,
    enabled: isEdit,
  });
  const record = isEdit ? (data?.data?.item ?? data?.data) : undefined;

  const initialData = useMemo(() => {
    if (!isEdit) {
      return {
        locationType: "warehouse",
        locationId: "",
        item: null,
        quantity: 1,
        serials: [],
        note: "",
      };
    }
    if (!record) return undefined;
    const label = (x) => (isRTL && x?.nameAr) || x?.name;
    const serials = (record.serials ?? []).map(serialText);
    return {
      id: record.id,
      locationType: record.warehouseId ? "warehouse" : "branch",
      locationId: record.warehouseId ?? record.branchId,
      item: {
        productId: record.productId,
        productValueId: record.productValueId ?? null,
        name: record.productName,
        variationName: (record.attributes ?? [])
          .map((a) => `${label(a)}: ${label(a.value)}`)
          .join(" / "),
        hasSerial: serials.length > 0,
      },
      quantity: Number(record.quantity),
      serials,
      note: record.note ?? "",
    };
  }, [isEdit, record, isRTL]);

  const transformPayload = (values) => {
    // serials is only filled for serial products
    const serials = values.serials ?? [];
    const changes = {
      quantity: serials.length || values.quantity,
      serials,
      note: values.note.trim(),
    };

    // Sending a new product or location on a stocking waste returns 400
    if (record?.stockingId) return changes;

    const isWarehouse = values.locationType === "warehouse";
    return {
      ...changes,
      productId: values.item.productId,
      productValueId: values.item.productValueId,
      warehouseId: isWarehouse ? values.locationId : null,
      branchId: isWarehouse ? null : values.locationId,
    };
  };

  if (isEdit && isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <LoadingSpinner className="h-6 w-6 text-primary" />
      </div>
    );
  }

  if (isEdit && (isError || !record)) {
    return (
      <p className="p-6 text-center text-sm text-muted-foreground">
        {t("Could not load this record. Go back and try again.")}
      </p>
    );
  }

  return (
    <AddPage
      key={id ?? "new"}
      title="Wasted Product"
      apiUrl={API_URL}
      queryKey={[QUERY_KEY, "location-stock", "warehouses", "products"]}
      method={isEdit ? "PUT" : "POST"}
      initialData={initialData}
      transformPayload={transformPayload}
      onSuccessAction={() => navigate("/wasted-products")}
    >
      {(form) => <WasteFields form={form} record={record} />}
    </AddPage>
  );
}