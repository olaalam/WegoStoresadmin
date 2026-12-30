import { useLocation, useNavigate, useParams } from "react-router-dom";
import AddPage from "@/components/AddPage";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";

// The API may return name as { en, ar }, as ["Cairo", "القاهرة"], or as a plain string
const pickName = (name, lang) => {
  if (!name) return "";
  if (Array.isArray(name)) return name[lang === "en" ? 0 : 1] || "";
  if (typeof name === "object") {
    const value = name[lang];
    return Array.isArray(value) ? value[0] || "" : value || "";
  }
  return lang === "en" ? String(name) : "";
};

export default function CityForm() {
  const { t } = useI18n();
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const initialFromState = location.state?.item;
  const isEdit = Boolean(id);

  // Always fetch by id in edit mode, even when the row was passed in router state
  const { data, isLoading } = useGet({
    key: ["city", id],
    url: `/sub_admin/cities/${id}`,
    enabled: isEdit,
  });

  // Fresh API data wins; router state is only a fallback while it loads
  const rawCity = data?.data?.city || initialFromState;
  const initialData = rawCity
    ? {
        ...rawCity,
        name_en: pickName(rawCity.name, "en"),
        name_ar: pickName(rawCity.name, "ar"),
      }
    : undefined;

  const fields = [
    {
      name: "name_en",
      label: "City Name (Primary / EN)",
      required: true,
      placeholder: "Cairo",
    },
    {
      name: "name_ar",
      label: "City Name (Secondary / AR)",
      required: false,
      placeholder: "القاهرة",
    },
    { name: "status", label: "Active", type: "switch", required: false },
  ];

  if (isEdit && isLoading && !initialFromState) {
    return <div className="p-6 text-sm text-muted-foreground">{t("Loading city…")}</div>;
  }

  return (
    <AddPage
      // Remount when the fetched city arrives so the form picks up the new values
      key={data?.data?.city ? `city-${id}-loaded` : `city-${id ?? "new"}`}
      title="City"
      apiUrl="/sub_admin/cities"
      queryKey="cities"
      method={isEdit ? "PUT" : "POST"}
      fields={fields}
      initialData={initialData}
      transformPayload={(values) => {
        const names = [values.name_en.trim()];
        if (values.name_ar?.trim()) names.push(values.name_ar.trim());
        return {
          name: names,
          status: values.status !== undefined ? Boolean(values.status) : true,
        };
      }}
      onSuccessAction={() => navigate("/cities")}
    />
  );
}