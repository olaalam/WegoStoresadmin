import { useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import AddPage from "@/components/AddPage";
import LoadingSpinner from "@/components/LoadingSpinner";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";

const API_URL = "/sub_admin/expense-categories";
const QUERY_KEY = "expense-categories";

const FIELDS = [
  { name: "name",   label: "Name",        type: "text", required: true },
  { name: "nameAr", label: "Arabic Name", type: "text", required: true },
  { name: "status", label: "Active",      type: "switch" },
];

export default function ExpenseCategoryForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useI18n();
  const isEdit = Boolean(id);

  const { data, isLoading, isError } = useGet({
    key: [QUERY_KEY, id],
    url: `${API_URL}/${id}`,
    enabled: isEdit,
  });

  const category = data?.data?.item ?? data?.data;

  const initialData = useMemo(() => {
    if (!isEdit) return { status: true };
    if (!category) return undefined;
    return {
      id: category.id,
      name: category.name ?? "",
      nameAr: category.nameAr ?? "",
      status: category.status === "active",
    };
  }, [isEdit, category]);

  const transformPayload = (values) => ({
    name: values.name?.trim(),
    nameAr: values.nameAr?.trim(),
    status: values.status ? "active" : "inactive",
  });

  if (isEdit && isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <LoadingSpinner className="h-6 w-6 text-primary" />
      </div>
    );
  }

  if (isEdit && (isError || !category)) {
    return (
      <p className="p-6 text-center text-sm text-muted-foreground">
        {t("Could not load this category. Go back and try again.")}
      </p>
    );
  }

  return (
    <AddPage
      key={id ?? "new"}
      title="Expense Category"
      apiUrl={API_URL}
      queryKey={QUERY_KEY}
      method={isEdit ? "PUT" : "POST"}
      fields={FIELDS}
      initialData={initialData}
      transformPayload={transformPayload}
      onSuccessAction={() => navigate("/expense-categories")}
    />
  );
}
