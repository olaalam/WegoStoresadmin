import { useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import AddPage from "@/components/AddPage";
import LoadingSpinner from "@/components/LoadingSpinner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";

const API_URL = "/sub_admin/financial-accounts";
const QUERY_KEY = "financial-accounts";

export default function FinancialAdd() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useI18n();
  const isEdit = Boolean(id);

  const { data, isLoading, isError } = useGet({
    key: [QUERY_KEY, id],
    url: `${API_URL}/${id}`,
    enabled: isEdit,
  });

  const account = data?.data?.item ?? data?.data;
  const isDefault = Boolean(account?.isDefault);
  // Balance moved away from startCash, so the account already has transactions
  const startCashLocked =
    isEdit && account && Number(account.balance) !== Number(account.startCash);

  const initialData = useMemo(() => {
    if (!isEdit) return { status: true };
    if (!account) return undefined;
    return {
      id: account.id,
      name: account.name,
      nameAr: account.nameAr,
      startCash: Number(account.startCash),
      icon: account.icon ?? undefined,
      status: account.status === "active",
    };
  }, [isEdit, account]);

  const fields = useMemo(() => {
    const statusField = { name: "status", label: "Active", type: "switch" };
    if (isDefault) return [statusField];

    return [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "nameAr", label: "Arabic Name", type: "text", required: true },
      { name: "icon", label: "Icon", type: "file", accept: "image/*" },
      statusField,
    ];
  }, [isDefault]);

  // Sends only the writable keys (never balance, branches or branchIds)
  const transformPayload = (values) => {
    const status = values.status ? "active" : "inactive";
    if (isDefault) return { status };

    const payload = {
      name: values.name?.trim(),
      nameAr: values.nameAr?.trim(),
      status,
    };

    // The API returns 400 if startCash is sent after the first transaction,
    // so on edit send it only when the user actually changed it
    const startCashChanged =
      !isEdit || Number(values.startCash) !== Number(account?.startCash);
    if (startCashChanged && !startCashLocked) {
      payload.startCash = values.startCash;
    }

    // An unchanged icon is still a URL string; send it only when a new file is picked
    if (values.icon instanceof File) payload.icon = values.icon;

    return payload;
  };

  if (isEdit && isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <LoadingSpinner className="h-6 w-6 text-primary" />
      </div>
    );
  }

  if (isEdit && (isError || !account)) {
    return (
      <p className="p-6 text-center text-sm text-muted-foreground">
        {t("Could not load this account. Go back and try again.")}
      </p>
    );
  }

  return (
    <AddPage
      key={id ?? "new"}
      title="Financial Account"
      apiUrl={API_URL}
      queryKey={QUERY_KEY}
      method={isEdit ? "PUT" : "POST"}
      fields={fields}
      initialData={initialData}
      transformPayload={transformPayload}
      onSuccessAction={() => navigate("/financial-accounts")}
    >
      {({ register, formState: { errors } }) =>
        isDefault ? (
          <p className="text-sm text-muted-foreground">
            {t("This is the default Cash account. Only its status can be changed.")}
          </p>
        ) : (
          <div className="space-y-2 md:w-[calc(50%-0.75rem)]">
            <Label htmlFor="startCash">
              {t("Start Cash")} <span className="text-destructive">*</span>
            </Label>
            <Input
              id="startCash"
              type="number"
              min="0"
              step="any"
              readOnly={startCashLocked}
              aria-invalid={!!errors.startCash}
              className={startCashLocked ? "bg-muted text-muted-foreground" : ""}
              {...register("startCash", {
                required: "This field is required",
                valueAsNumber: true,
                min: { value: 0, message: "Start cash must be 0 or more" },
              })}
            />
            {errors.startCash && (
              <p className="text-xs text-destructive">{t(errors.startCash.message)}</p>
            )}
            {isEdit && (
              <p className="text-xs text-muted-foreground">
                {startCashLocked
                  ? t("Locked because this account already has transactions.")
                  : t("Can be changed only before the first expense or purchase payment.")}
              </p>
            )}
          </div>
        )
      }
    </AddPage>
  );
}