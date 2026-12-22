import { useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import AddPage from "@/components/AddPage";
import LoadingSpinner from "@/components/LoadingSpinner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";

const API_URL = "/sub_admin/suppliers";
const QUERY_KEY = "suppliers";

const REQUIRED_KEYS = ["name", "phone"];
const OPTIONAL_KEYS = ["companyName", "email", "address"];
const OPENING_FIELDS = [
  { name: "debit", label: "Opening Debit" },
  { name: "credit", label: "Opening Credit" },
];

const FIELDS = [
  {
    name: "name",
    label: "Name",
    type: "text",
    requiredWhen: (_values, isEdit) => !isEdit,
  },
  {
    name: "phone",
    label: "Phone",
    type: "tel",
    requiredWhen: (_values, isEdit) => !isEdit,
  },
  { name: "companyName", label: "Company Name", type: "text" },
  { name: "email", label: "Email", type: "email" },
  { name: "city_id", label: "City", type: "select" },
  { name: "address", label: "Address", type: "textarea", fullWidth: true },
];

export default function SupplierAdd() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, language } = useI18n();
  const isEdit = Boolean(id);

  const { data, isLoading, isError } = useGet({
    key: [QUERY_KEY, id],
    url: `${API_URL}/${id}`,
    enabled: isEdit,
  });

  const supplier = data?.data?.item ?? data?.data;

  const { data: citiesData } = useGet({
    key: ["suppliers-lists", language],
    url: `${API_URL}/lists`,
    params: { lang: language },
  });

  const cities = citiesData?.data?.cities ?? [];
  const cityValue = supplier?.city_id ?? "";

  const fields = useMemo(() => {
    const options = cities
      .map((city) => ({
        value: String(city.id),
        label: city.name,
      }));

    return FIELDS.map((field) =>
      field.name === "city_id"
        ? { ...field, options: [{ value: "", label: "No city" }, ...options] }
        : field
    );
  }, [cities]);

  const initialData = useMemo(() => {
    if (!isEdit) return { debit: 0, credit: 0 };
    if (!supplier) return undefined;
    const values = { id: supplier.id };
    [...REQUIRED_KEYS, ...OPTIONAL_KEYS].forEach((key) => {
      values[key] = supplier[key] ?? "";
    });
    values.city_id = cityValue;
    return values;
  }, [isEdit, supplier, cityValue]);

  const transformPayload = (values) => {
    const payload = {};

    REQUIRED_KEYS.forEach((key) => {
      const value = values[key]?.trim();
      if (!isEdit || value) payload[key] = value;
    });

    // On create, skip empty optional fields. On edit, send null so they can be cleared.
    OPTIONAL_KEYS.forEach((key) => {
      const value = values[key]?.trim() ?? "";
      if (isEdit) payload[key] = value || null;
      else if (value) payload[key] = value;
    });

    if (isEdit) payload.city_id = values.city_id || null;
    else if (values.city_id) payload.city_id = values.city_id;

    // debit and credit are opening values: sending them on PUT returns 400
    if (!isEdit) {
      OPENING_FIELDS.forEach(({ name }) => {
        if (Number.isFinite(values[name])) payload[name] = values[name];
      });
    }

    return payload;
  };

  if (isEdit && isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <LoadingSpinner className="h-6 w-6 text-primary" />
      </div>
    );
  }

  if (isEdit && (isError || !supplier)) {
    return (
      <p className="p-6 text-center text-sm text-muted-foreground">
        {t("Could not load this supplier. Go back and try again.")}
      </p>
    );
  }

  return (
    <AddPage
      key={id ?? "new"}
      title="Supplier"
      apiUrl={API_URL}
      queryKey={QUERY_KEY}
      method={isEdit ? "PUT" : "POST"}
      fields={fields}
      initialData={initialData}
      transformPayload={transformPayload}
      onSuccessAction={() => navigate("/suppliers")}
    >
      {({ register, formState: { errors } }) =>
        isEdit ? (
          <p className="text-sm text-muted-foreground">
            {t("Current balance")}:{" "}
            <span className="font-bold tabular-nums text-foreground">
              {Number(supplier.balance ?? 0).toFixed(2)}
            </span>
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {OPENING_FIELDS.map(({ name, label }) => (
              <div key={name} className="space-y-2">
                <Label htmlFor={name}>{t(label)}</Label>
                <Input
                  id={name}
                  type="number"
                  min="0"
                  step="any"
                  aria-invalid={!!errors[name]}
                  {...register(name, {
                    valueAsNumber: true,
                    min: { value: 0, message: "Value must be 0 or more" },
                  })}
                />
                {errors[name] && (
                  <p className="text-xs text-destructive">
                    {t(errors[name].message)}
                  </p>
                )}
              </div>
            ))}
          </div>
        )
      }
    </AddPage>
  );
}