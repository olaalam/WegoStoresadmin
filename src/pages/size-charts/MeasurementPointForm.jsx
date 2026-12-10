import { useLocation, useNavigate, useParams } from "react-router-dom";
import AddPage from "@/components/AddPage";
import { useGet } from "@/hooks/useGet";

export default function MeasurementPointForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const initialFromState = location.state?.item;
  const { data } = useGet({
    key: ["measurement-point", id],
    url: `/sub_admin/measurement_points/${id}`,
    enabled: Boolean(id) && !initialFromState,
  });
  const item = initialFromState || data?.data?.measurement_point;
  const initialData = item
    ? {
        ...item,
        name_ar: item.names?.ar || item.name || "",
        name_en: item.names?.en || "",
      }
    : undefined;

  return (
    <AddPage
      title="Measurement Point"
      apiUrl="/sub_admin/measurement_points"
      queryKey="measurement-points"
      method={id ? "PUT" : "POST"}
      initialData={initialData}
      fields={[
        {
          name: "name_ar",
          label: "Name (Arabic)",
          required: true,
          placeholder: "محيط الصدر",
        },
        {
          name: "name_en",
          label: "Name (English)",
          placeholder: "Chest",
        },
      ]}
      transformPayload={(values) => {
        const name = { ar: values.name_ar.trim() };
        if (values.name_en?.trim()) name.en = values.name_en.trim();
        return { name };
      }}
      onSuccessAction={() => navigate("/measurement-points")}
    />
  );
}
