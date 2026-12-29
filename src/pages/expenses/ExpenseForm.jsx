import { useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Controller, useWatch } from "react-hook-form";
import AddPage from "@/components/AddPage";
import LoadingSpinner from "@/components/LoadingSpinner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";

const API_URL = "/sub_admin/expenses";
const QUERY_KEY = "expenses";
const OPTIONS_PARAMS = { page: 1, limit: 200 };

const SELECT_CLASS =
  "h-10 w-full rounded-md border border-input bg-background px-3 text-sm disabled:opacity-50 disabled:cursor-not-allowed";

function ErrorText({ error }) {
  const { t } = useI18n();
  if (!error?.message) return null;
  return <p className="text-xs text-destructive">{t(error.message)}</p>;
}

// ── cascading selects rendered inside AddPage children ────────────────────
function ExpenseFields({ form, record }) {
  const { t } = useI18n();
  const { control, register, setValue, formState: { errors } } = form;

  const [pointOfSaleId, cashierShiftId] = useWatch({
    control,
    name: ["pointOfSaleId", "cashierShiftId"],
  });

  // ── option lists ──────────────────────────────────────────────────────────
  const { data: posData } = useGet({
    key: ["points-of-sale", "options"],
    url: "/sub_admin/points-of-sale",
    params: OPTIONS_PARAMS,
  });
  const { data: categoriesData } = useGet({
    key: ["expense-categories", "options"],
    url: "/sub_admin/expense-categories",
    params: { ...OPTIONS_PARAMS, status: "active" },
  });
  // Cashier shifts that belong to the chosen POS
  const { data: shiftsData } = useGet({
    key: ["cashier-shifts", "options", pointOfSaleId],
    url: "/sub_admin/cashier-shifts",
    params: { ...OPTIONS_PARAMS, ...(pointOfSaleId ? { pointOfSaleId } : {}) },
    enabled: Boolean(pointOfSaleId),
  });
  // Cashiers on the chosen shift
  const { data: cashiersData } = useGet({
    key: ["cashier-shift-cashiers", cashierShiftId],
    url: `/sub_admin/cashier-shifts/${cashierShiftId}`,
    enabled: Boolean(cashierShiftId),
  });
  // Financial accounts for the chosen POS
  const { data: accountsData } = useGet({
    key: ["pos-accounts", pointOfSaleId],
    url: `/sub_admin/points-of-sale/${pointOfSaleId}/financial-accounts`,
    enabled: Boolean(pointOfSaleId),
  });

  const posList = posData?.data?.items ?? [];
  const categoryList = categoriesData?.data?.items ?? [];
  const shiftList = shiftsData?.data?.items ?? [];

  // The cashier-shift detail may return cashiers as an array inside the item
  const shiftDetail =
    cashiersData?.data?.item ?? cashiersData?.data ?? cashiersData?.data?.items?.[0];
  const cashierList = shiftDetail?.cashiers ?? [];

  // Active accounts linked to the chosen POS
  const rawAccounts =
    accountsData?.data?.items ??
    accountsData?.data?.financialAccounts ??
    accountsData?.data ??
    [];
  const accountList = Array.isArray(rawAccounts)
    ? rawAccounts.filter((a) => a.status === "active" || a.isActive)
    : [];

  const isEdit = Boolean(record);

  return (
    <div className="space-y-6">
      {/* name / nameAr */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="name">
            {t("Name")} <span className="text-destructive">*</span>
          </Label>
          <Input
            id="name"
            aria-invalid={!!errors.name}
            className={errors.name ? "border-destructive" : ""}
            {...register("name", {
              validate: (v) => !!v?.trim() || "This field is required",
            })}
          />
          <ErrorText error={errors.name} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="nameAr">
            {t("Arabic Name")} <span className="text-destructive">*</span>
          </Label>
          <Input
            id="nameAr"
            dir="rtl"
            aria-invalid={!!errors.nameAr}
            className={errors.nameAr ? "border-destructive" : ""}
            {...register("nameAr", {
              validate: (v) => !!v?.trim() || "This field is required",
            })}
          />
          <ErrorText error={errors.nameAr} />
        </div>
      </div>

      {/* category / amount */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="expenseCategoryId">
            {t("Category")} <span className="text-destructive">*</span>
          </Label>
          <Controller
            name="expenseCategoryId"
            control={control}
            rules={{ required: "This field is required" }}
            render={({ field }) => (
              <select
                id="expenseCategoryId"
                {...field}
                className={
                  SELECT_CLASS + (errors.expenseCategoryId ? " border-destructive" : "")
                }
              >
                <option value="">{t("Select category")}</option>
                {categoryList.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            )}
          />
          <ErrorText error={errors.expenseCategoryId} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="amount">
            {t("Amount")} <span className="text-destructive">*</span>
          </Label>
          <Input
            id="amount"
            type="number"
            step="any"
            min="0.01"
            aria-invalid={!!errors.amount}
            className={errors.amount ? "border-destructive" : ""}
            {...register("amount", {
              valueAsNumber: true,
              validate: (v) =>
                (Number.isFinite(v) && v > 0) || "Amount must be greater than 0",
            })}
          />
          <ErrorText error={errors.amount} />
        </div>
      </div>

      {/* Point of Sale */}
      <div className="space-y-2">
        <Label htmlFor="pointOfSaleId">
          {t("Point of Sale")} <span className="text-destructive">*</span>
        </Label>
        <Controller
          name="pointOfSaleId"
          control={control}
          rules={{ required: "This field is required" }}
          render={({ field }) => (
            <select
              id="pointOfSaleId"
              disabled={isEdit}
              className={
                SELECT_CLASS + (errors.pointOfSaleId ? " border-destructive" : "")
              }
              value={field.value ?? ""}
              onChange={(e) => {
                field.onChange(e.target.value);
                // Cascade: clear dependent fields
                setValue("cashierShiftId", "");
                setValue("cashierId", "");
                setValue("financialAccountId", "");
              }}
            >
              <option value="">{t("Select point of sale")}</option>
              {posList.map((pos) => (
                <option key={pos.id} value={pos.id}>
                  {pos.name}
                </option>
              ))}
            </select>
          )}
        />
        <ErrorText error={errors.pointOfSaleId} />
      </div>

      {/* Cashier Shift */}
      <div className="space-y-2">
        <Label htmlFor="cashierShiftId">
          {t("Cashier Shift")} <span className="text-destructive">*</span>
        </Label>
        <Controller
          name="cashierShiftId"
          control={control}
          rules={{ required: "This field is required" }}
          render={({ field }) => (
            <select
              id="cashierShiftId"
              disabled={!pointOfSaleId || isEdit}
              className={
                SELECT_CLASS + (errors.cashierShiftId ? " border-destructive" : "")
              }
              value={field.value ?? ""}
              onChange={(e) => {
                field.onChange(e.target.value);
                setValue("cashierId", "");
              }}
            >
              <option value="">{t("Select cashier shift")}</option>
              {shiftList.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.pointOfSaleName
                    ? `${s.pointOfSaleName} – ${s.shiftName ?? s.id}`
                    : String(s.id)}
                </option>
              ))}
            </select>
          )}
        />
        <ErrorText error={errors.cashierShiftId} />
      </div>

      {/* Cashier */}
      <div className="space-y-2">
        <Label htmlFor="cashierId">
          {t("Cashier")} <span className="text-destructive">*</span>
        </Label>
        <Controller
          name="cashierId"
          control={control}
          rules={{ required: "This field is required" }}
          render={({ field }) => (
            <select
              id="cashierId"
              disabled={!cashierShiftId || isEdit}
              className={
                SELECT_CLASS + (errors.cashierId ? " border-destructive" : "")
              }
              value={field.value ?? ""}
              onChange={(e) => field.onChange(e.target.value)}
            >
              <option value="">{t("Select cashier")}</option>
              {cashierList.map((c) => (
                <option key={c.cashierId ?? c.id} value={c.cashierId ?? c.id}>
                  {c.cashierName ?? c.name}
                </option>
              ))}
            </select>
          )}
        />
        <ErrorText error={errors.cashierId} />
      </div>

      {/* Financial Account */}
      <div className="space-y-2">
        <Label htmlFor="financialAccountId">
          {t("Financial Account")} <span className="text-destructive">*</span>
        </Label>
        <Controller
          name="financialAccountId"
          control={control}
          rules={{ required: "This field is required" }}
          render={({ field }) => (
            <select
              id="financialAccountId"
              disabled={!pointOfSaleId || isEdit}
              className={
                SELECT_CLASS + (errors.financialAccountId ? " border-destructive" : "")
              }
              value={field.value ?? ""}
              onChange={(e) => field.onChange(e.target.value)}
            >
              <option value="">{t("Select account")}</option>
              {accountList.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          )}
        />
        <ErrorText error={errors.financialAccountId} />
        {pointOfSaleId && accountList.length === 0 && (
          <p className="text-xs text-muted-foreground">
            {t("No active financial accounts found for this point of sale.")}
          </p>
        )}
      </div>

      {/* Note */}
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

// ── page ──────────────────────────────────────────────────────────────────
export default function ExpenseForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useI18n();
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
        name: "",
        nameAr: "",
        expenseCategoryId: "",
        amount: "",
        pointOfSaleId: "",
        cashierShiftId: "",
        cashierId: "",
        financialAccountId: "",
        note: "",
      };
    }
    if (!record) return undefined;
    return {
      id: record.id,
      name: record.name ?? "",
      nameAr: record.nameAr ?? "",
      expenseCategoryId: record.expenseCategoryId ?? "",
      amount: Number(record.amount),
      // On edit, the POS / shift / cashier / account are read-only display only —
      // keep them in state so the selects are populated but disable the controls.
      pointOfSaleId: record.pointOfSaleId ?? "",
      cashierShiftId: record.cashierShiftId ?? "",
      cashierId: record.cashierId ?? "",
      financialAccountId: record.financialAccountId ?? "",
      note: record.note ?? "",
    };
  }, [isEdit, record]);

  const transformPayload = (values) => {
    const payload = {
      name: values.name?.trim(),
      nameAr: values.nameAr?.trim(),
      expenseCategoryId: values.expenseCategoryId,
      amount: values.amount,
      note: values.note?.trim() ?? "",
    };
    // On create, also send the relationship fields
    if (!isEdit) {
      payload.pointOfSaleId = values.pointOfSaleId;
      payload.cashierShiftId = values.cashierShiftId;
      payload.cashierId = values.cashierId;
      payload.financialAccountId = values.financialAccountId;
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

  if (isEdit && (isError || !record)) {
    return (
      <p className="p-6 text-center text-sm text-muted-foreground">
        {t("Could not load this expense. Go back and try again.")}
      </p>
    );
  }

  return (
    <AddPage
      key={id ?? "new"}
      title="Expense"
      apiUrl={API_URL}
      queryKey={[QUERY_KEY, "expense-categories", "financial-accounts"]}
      method={isEdit ? "PUT" : "POST"}
      initialData={initialData}
      transformPayload={transformPayload}
      onSuccessAction={() => navigate("/expenses")}
    >
      {(form) => <ExpenseFields form={form} record={isEdit ? record : null} />}
    </AddPage>
  );
}
