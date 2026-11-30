import { useLocation, useNavigate, useParams } from "react-router-dom";
import AddPage from "@/components/AddPage";
import { useGet } from "@/hooks/useGet";

const formatLocalizedLabel = (val) => {
  if (!val) return "";
  if (typeof val === "string") return val;
  if (Array.isArray(val)) return val.filter(Boolean).join(" / ");
  if (typeof val === "object") {
    return (
      [val.en, val.ar].filter(Boolean).join(" / ") ||
      Object.values(val).filter(Boolean).join(" / ")
    );
  }
  return String(val);
};

const extractLocalizedPart = (val, keys, arrayIndex) => {
  if (!val) return "";
  if (typeof val === "string") return arrayIndex === 0 ? val : "";
  if (Array.isArray(val)) return val[arrayIndex] || "";
  if (typeof val === "object") {
    for (const k of keys) {
      if (val[k]) return val[k];
    }
  }
  return "";
};

export default function ZoneForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const initialFromState = location.state?.item;

  const { data } = useGet({
    key: ["zone", id],
    url: `/sub_admin/zones/${id}`,
    enabled: Boolean(id) && !initialFromState,
  });

  const { data: listsRes } = useGet({
    key: ["zones-lists"],
    url: "/sub_admin/zones/lists",
  });

  const cityOptions = (listsRes?.data?.cities || []).map((c) => ({
    label: formatLocalizedLabel(c.name),
    value: c.id,
  }));

  const rawZone = initialFromState || data?.data?.zone;
  const initialData = rawZone
    ? {
        ...rawZone,
        name_en: extractLocalizedPart(rawZone.name, ["en"], 0),
        name_ar: extractLocalizedPart(rawZone.name, ["ar"], 1),
      }
    : undefined;

  const fields = [
    {
      name: "name_en",
      label: "Zone Name (Primary / EN)",
      required: true,
      placeholder: "Nasr City",
    },
    {
      name: "name_ar",
      label: "Zone Name (Secondary / AR)",
      required: false,
      placeholder: "مدينة نصر",
    },
    {
      name: "city_id",
      label: "City",
      type: "select",
      required: true,
      options: cityOptions,
    },
    { name: "status", label: "Active", type: "switch", required: false },
  ];

  return (
    <AddPage
      title="Zone"
      apiUrl="/sub_admin/zones"
      queryKey="zones"
      method={id ? "PUT" : "POST"}
      fields={fields}
      initialData={initialData}
      transformPayload={(values) => {
        const names = [values.name_en.trim()];
        if (values.name_ar?.trim()) names.push(values.name_ar.trim());
        return {
          name: names,
          city_id: values.city_id,
          status: values.status !== undefined ? Boolean(values.status) : true,
        };
      }}
      onSuccessAction={() => navigate("/zones")}
    />
  );
}