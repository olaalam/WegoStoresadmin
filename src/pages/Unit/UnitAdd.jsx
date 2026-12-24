import { useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useWatch } from "react-hook-form";
import AddPage from "@/components/AddPage";
import LoadingSpinner from "@/components/LoadingSpinner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";

const API_URL = "/sub_admin/units";
const QUERY_KEY = "units";
const TEXT_KEYS = ["name", "nameAr", "abbreviation"];

// Shown only for derived units; a base unit has no value or operator
function ConversionFields({ form, units }) {
  const { t, isRTL } = useI18n();
  const {
    control,
    register,
    formState: { errors },
  } = form;
  const [baseUnitId, operator, value, name] = useWatch({
    control,
    name: ["baseUnitId", "operator", "value", "name"],
  });

  if (!baseUnitId) return null;

  const base = units.find((u) => u.id === baseUnitId);
  const baseName = (isRTL && base?.nameAr) || base?.name;

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      <div className="space-y-2">
        <Label htmlFor="operator">
          {t("Operator")} <span className="text-destructive">*</span>
        </Label>
        <select
          id="operator"
          aria-invalid={!!errors.operator}
          className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
          {...register("operator", {
            validate: (v, values) =>
              !values.baseUnitId || !!v || "This field is required",
          })}
        >
          <option value="">{t("Select operator")}</option>
          <option value="multiply">{t("Multiply")}</option>
          <option value="divide">{t("Divide")}</option>
        </select>
        {errors.operator && (
          <p className="text-xs text-destructive">{t(errors.operator.message)}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="value">
          {t("Value")} <span className="text-destructive">*</span>
        </Label>
        <Input
          id="value"
          type="number"
          step="any"
          aria-invalid={!!errors.value}
          {...register("value", {
            validate: (v, values) =>
              !values.baseUnitId ||
              Number(v) > 0 ||
              "Value must be greater than 0",
          })}
        />
        {errors.value && (
          <p className="text-xs text-destructive">{t(errors.value.message)}</p>
        )}
      </div>

      {operator && Number(value) > 0 && baseName && (
        <p className="text-sm font-medium md:col-span-2">
          1 {name || t("unit")} ={" "}
          {operator === "multiply"
            ? `${value} × ${baseName}`
            : `${baseName} ÷ ${value}`}
        </p>
      )}
    </div>
  );
}

export default function UnitAdd() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, isRTL } = useI18n();
  const isEdit = Boolean(id);

  const { data, isLoading, isError } = useGet({
    key: [QUERY_KEY, id],
    url: `${API_URL}/${id}`,
    enabled: isEdit,
  });
  const { data: allData, isLoading: isUnitsLoading } = useGet({
    key: [QUERY_KEY, "options"],
    url: API_URL,
    params: { page: 1, limit: 100 },
  });

  const unit = data?.data?.item ?? data?.data;
  const units = allData?.data?.items ?? [];

  const initialData = useMemo(() => {
    if (!isEdit) {
      return {
        name: "",
        nameAr: "",
        abbreviation: "",
        baseUnitId: "",
        operator: "",
        value: "",
        note: "",
      };
    }
    if (!unit) return undefined;
    return {
      id: unit.id,
      name: unit.name,
      nameAr: unit.nameAr,
      abbreviation: unit.abbreviation,
      baseUnitId: unit.baseUnitId ?? "",
      operator: unit.operator ?? "",
      value: unit.value != null ? String(Number(unit.value)) : "",
      note: unit.note ?? "",
    };
  }, [isEdit, unit]);

  const fields = useMemo(() => {
    // Only base units can be picked, and never the unit itself
    const options = (allData?.data?.items ?? [])
      .filter((u) => !u.baseUnitId && u.id !== id)
      .map((u) => ({ value: u.id, label: (isRTL && u.nameAr) || u.name }));

    return [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "nameAr", label: "Arabic Name", type: "text", required: true },
      { name: "abbreviation", label: "Abbreviation", type: "text", required: true },
      {
        name: "baseUnitId",
        label: "Base Unit",
        type: "select",
        options: [{ value: "", label: "None (this is a base unit)" }, ...options],
      },
      { name: "note", label: "Note", type: "textarea", fullWidth: true },
    ];
  }, [allData, id, isRTL]);

  const transformPayload = (values) => {
    const payload = {};
    TEXT_KEYS.forEach((key) => {
      payload[key] = values[key].trim();
    });

    const note = values.note?.trim() ?? "";
    if (isEdit || note) payload.note = note;

    if (values.baseUnitId) {
      payload.baseUnitId = values.baseUnitId;
      payload.operator = values.operator;
      payload.value = Number(values.value);
    } else {
      payload.baseUnitId = null;
      // Sending these for a base unit returns 400, so null them only
      // when a derived unit is being turned into a base unit
      if (isEdit && unit?.baseUnitId) {
        payload.operator = null;
        payload.value = null;
      }
    }

    return payload;
  };

  if ((isEdit && isLoading) || isUnitsLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <LoadingSpinner className="h-6 w-6 text-primary" />
      </div>
    );
  }

  if (isEdit && (isError || !unit)) {
    return (
      <p className="p-6 text-center text-sm text-muted-foreground">
        {t("Could not load this unit. Go back and try again.")}
      </p>
    );
  }

  return (
    <AddPage
      key={id ?? "new"}
      title="Unit"
      apiUrl={API_URL}
      queryKey={QUERY_KEY}
      method={isEdit ? "PUT" : "POST"}
      fields={fields}
      initialData={initialData}
      transformPayload={transformPayload}
      onSuccessAction={() => navigate("/units")}
    >
      {(form) => <ConversionFields form={form} units={units} />}
    </AddPage>
  );
}