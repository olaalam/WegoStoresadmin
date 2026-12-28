import { useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Controller, useWatch } from "react-hook-form";
import AddPage from "@/components/AddPage";
import LoadingSpinner from "@/components/LoadingSpinner";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";

const API_URL = "/sub_admin/warehouses";
const QUERY_KEY = "warehouses";

const FIELDS = [
  { name: "name", label: "Name", type: "text", required: true },
  { name: "nameAr", label: "Arabic Name", type: "text", required: true },
  { name: "allBranches", label: "All Branches", type: "switch" },
  { name: "status", label: "Active", type: "switch" },
];

// Branch checklist, hidden when the warehouse is connected to every branch
function BranchPicker({ control, branches }) {
  const { t, isRTL } = useI18n();
  const allBranches = useWatch({ control, name: "allBranches" });

  if (allBranches) {
    return (
      <p className="text-sm text-muted-foreground">
        {t("Connected to every branch, including branches created later.")}
      </p>
    );
  }

  return (
    <Controller
      name="branchIds"
      control={control}
      shouldUnregister={false}
      rules={{
        // An empty list means "all branches", so require a choice here
        validate: (value, values) =>
          values.allBranches || value?.length > 0 || "Select at least one branch",
      }}
      render={({ field: { value = [], onChange }, fieldState: { error } }) => (
        <fieldset>
          <legend className="mb-2 text-sm font-medium">
            {t("Branches")} <span className="text-destructive">*</span>
          </legend>
          {!branches.length ? (
            <p className="text-sm text-muted-foreground">
              {t("No branches found.")}
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {branches.map((branch) => (
                <label
                  key={branch.id}
                  className="flex cursor-pointer items-center gap-2.5 rounded-lg border p-3 text-sm has-[:checked]:border-foreground has-[:checked]:bg-muted"
                >
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-zinc-800"
                    checked={value.includes(branch.id)}
                    onChange={(e) =>
                      onChange(
                        e.target.checked
                          ? [...value, branch.id]
                          : value.filter((id) => id !== branch.id)
                      )
                    }
                  />
                  {(isRTL && branch.nameAr) || branch.name}
                </label>
              ))}
            </div>
          )}
          <p className="mt-2 text-xs text-muted-foreground">
            {t("Branches created later are not added automatically.")}
          </p>
          {error && (
            <p className="mt-1 text-xs text-destructive">{t(error.message)}</p>
          )}
        </fieldset>
      )}
    />
  );
}

export default function WarehouseAdd() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useI18n();
  const isEdit = Boolean(id);

  const { data, isLoading, isError } = useGet({
    key: [QUERY_KEY, id],
    url: `${API_URL}/${id}`,
    enabled: isEdit,
  });
  const { data: branchesData, isLoading: isBranchesLoading } = useGet({
    key: ["branches", "options"],
    url: "/sub_admin/branches",
    params: { page: 1, limit: 100 },
  });

  const warehouse = data?.data?.item ?? data?.data;

  const initialData = useMemo(() => {
    if (!isEdit) {
      return {
        name: "",
        nameAr: "",
        allBranches: true,
        branchIds: [],
        status: true,
      };
    }
    if (!warehouse) return undefined;
    return {
      id: warehouse.id,
      name: warehouse.name,
      nameAr: warehouse.nameAr,
      allBranches: Boolean(warehouse.allBranches),
      branchIds: warehouse.branchIds ?? [],
      status: warehouse.status === "active",
    };
  }, [isEdit, warehouse]);

  const branches = (branchesData?.data?.items ?? []).filter(
    (b) => b.status === "active" || initialData?.branchIds.includes(b.id)
  );

  // stock is read-only, so it is never sent
  const transformPayload = (values) => ({
    name: values.name.trim(),
    nameAr: values.nameAr.trim(),
    branchIds: values.allBranches ? [] : values.branchIds,
    status: values.status ? "active" : "inactive",
  });

  if ((isEdit && isLoading) || isBranchesLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <LoadingSpinner className="h-6 w-6 text-primary" />
      </div>
    );
  }

  if (isEdit && (isError || !warehouse)) {
    return (
      <p className="p-6 text-center text-sm text-muted-foreground">
        {t("Could not load this warehouse. Go back and try again.")}
      </p>
    );
  }

  return (
    <AddPage
      key={id ?? "new"}
      title="Warehouse"
      apiUrl={API_URL}
      queryKey={QUERY_KEY}
      method={isEdit ? "PUT" : "POST"}
      fields={FIELDS}
      initialData={initialData}
      transformPayload={transformPayload}
      onSuccessAction={() => navigate("/warehouses")}
    >
      {({ control }) => <BranchPicker control={control} branches={branches} />}
    </AddPage>
  );
}