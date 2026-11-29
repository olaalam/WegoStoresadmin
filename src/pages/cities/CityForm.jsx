import { useLocation, useNavigate, useParams } from "react-router-dom";
import AddPage from "@/components/AddPage";
import { useGet } from "@/hooks/useGet";

export default function CityForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const initialFromState = location.state?.item;

  const { data } = useGet({
    key: ["city", id],
    url: `/sub_admin/cities/${id}`,
    enabled: Boolean(id) && !initialFromState,
  });

  const rawCity = initialFromState || data?.data?.city;
  const initialData = rawCity
    ? {
        ...rawCity,
        name_en: Array.isArray(rawCity.name) ? rawCity.name[0] || "" : rawCity.name || "",
        name_ar: Array.isArray(rawCity.name) ? rawCity.name[1] || "" : "",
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

  return (
    <AddPage
      title="City"
      apiUrl="/sub_admin/cities"
      queryKey="cities"
      method={id ? "PUT" : "POST"}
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
