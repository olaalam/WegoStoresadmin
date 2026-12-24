import { useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Controller } from "react-hook-form";
import AddPage from "@/components/AddPage";
import LoadingSpinner from "@/components/LoadingSpinner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";

const API_URL = "/sub_admin/cashiers";
const SHIFTS_URL = "/sub_admin/shifts";
const QUERY_KEY = "cashiers";

export default function CashierAdd() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useI18n();
  const isEdit = Boolean(id);

  const { data, isLoading, isError } = useGet({
    key: [QUERY_KEY, id],
    url: `${API_URL}/${id}`,
    enabled: isEdit,
  });
  const { data: shiftsData } = useGet({
    key: ["shifts", "options"],
    url: SHIFTS_URL,
    params: { page: 1, limit: 100 },
  });

  const cashier = data?.data?.item ?? data?.data;
  const savedShiftId = cashier?.shiftId ?? "";

  const initialData = useMemo(() => {
    if (!isEdit) {
      return {
        name: "",
        phone: "",
        password: "",
        shiftId: "",
        isManager: false,
        reportAccess: "none",
        newDocs: [],
      };
    }
    if (!cashier) return undefined;
    return {
      id: cashier.id,
      name: cashier.name,
      phone: cashier.phone,
      password: "",
      shiftId: cashier.shiftId ?? "",
      isManager: Boolean(cashier.isManager),
      reportAccess: cashier.reportAccess,
      newDocs: [],
    };
  }, [isEdit, cashier]);

  const fields = useMemo(() => {
    const shifts = shiftsData?.data?.items ?? [];

    return [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "phone", label: "Phone", type: "tel", required: true },
      {
        name: "shiftId",
        label: "Shift",
        type: "select",
        // An inactive shift returns 400, so list it only if already assigned
        options: [
          { value: "", label: "No shift" },
          ...shifts
            .filter((s) => s.status === "active" || s.id === savedShiftId)
            .map((s) => ({
              value: s.id,
              label: s.status === "active" ? s.name : `${s.name} (inactive)`,
            })),
        ],
      },
      {
        name: "reportAccess",
        label: "Report Access",
        type: "select",
        required: true,
        options: [
          { value: "full", label: "Full" },
          { value: "partial", label: "Partial" },
          { value: "none", label: "None" },
        ],
      },
      { name: "isManager", label: "Manager", type: "switch" },
    ];
  }, [shiftsData, savedShiftId]);

  // Read-only session keys are never included (sending them returns 400)
  const transformPayload = (values) => {
    const payload = {
      name: values.name.trim(),
      phone: values.phone.trim(),
      isManager: Boolean(values.isManager),
      reportAccess: values.reportAccess,
    };

    if (values.password) payload.password = values.password;

    // Send shiftId only when it changed, so an inactive saved shift is not resent
    const shiftId = values.shiftId || null;
    if (!isEdit || shiftId !== (cashier?.shiftId ?? null)) {
      payload.shiftId = shiftId;
    }

    const files = values.newDocs ?? [];
    if (!files.length) return payload;

    // Images need multipart, where null is sent as an empty value
    const formData = new FormData();
    Object.entries(payload).forEach(([key, value]) => {
      if (value === null && !isEdit) return;
      formData.append(key, value ?? "");
    });
    files.forEach((file) => formData.append("docImage", file));
    return formData;
  };

  if (isEdit && isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <LoadingSpinner className="h-6 w-6 text-primary" />
      </div>
    );
  }

  if (isEdit && (isError || !cashier)) {
    return (
      <p className="p-6 text-center text-sm text-muted-foreground">
        {t("Could not load this cashier. Go back and try again.")}
      </p>
    );
  }

  return (
    <AddPage
      key={id ?? "new"}
      title="Cashier"
      apiUrl={API_URL}
      queryKey={QUERY_KEY}
      method={isEdit ? "PUT" : "POST"}
      fields={fields}
      initialData={initialData}
      transformPayload={transformPayload}
      onSuccessAction={() => navigate("/cashiers")}
    >
      {({ register, control, formState: { errors } }) => (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="password">
              {t("Password")}{" "}
              {!isEdit && <span className="text-destructive">*</span>}
            </Label>
            <Input
              id="password"
              type="password"
              autoComplete="new-password"
              placeholder={isEdit ? t("Leave empty to keep the current one") : ""}
              aria-invalid={!!errors.password}
              {...register("password", { required: !isEdit })}
            />
            {errors.password && (
              <p className="text-xs text-destructive">
                {t("This field is required")}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="docImage">{t("Document Images")}</Label>
            <Controller
              name="newDocs"
              control={control}
              render={({ field: { value = [], onChange } }) => (
                <>
                  <Input
                    id="docImage"
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => onChange(Array.from(e.target.files ?? []))}
                  />
                  {value.length > 0 && (
                    <ul className="text-xs text-muted-foreground">
                      {value.map((file, index) => (
                        <li key={`${file.name}-${index}`}>{file.name}</li>
                      ))}
                    </ul>
                  )}
                </>
              )}
            />
            {cashier?.docImage?.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {cashier.docImage.map((url) => (
                  <a key={url} href={url} target="_blank" rel="noreferrer">
                    <img
                      src={url}
                      alt={t("Document")}
                      className="h-20 w-20 rounded-lg border object-cover"
                    />
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </AddPage>
  );
}