import { useLocation, useNavigate, useParams } from "react-router-dom";
import AddPage from "@/components/AddPage";
import { useGet } from "@/hooks/useGet";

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
    label: c.name,
    value: c.id,
  }));

  const rawZone = initialFromState || data?.data?.zone;
  const initialData = rawZone
    ? {
        ...rawZone,
        name_en: Array.isArray(rawZone.name) ? rawZone.name[0] || "" : rawZone.name || "",
        name_ar: Array.isArray(rawZone.name) ? rawZone.name[1] || "" : "",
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
