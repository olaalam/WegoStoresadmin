import { useLocation, useNavigate, useParams } from "react-router-dom";
import AddPage from "@/components/AddPage";
import { useGet } from "@/hooks/useGet";

export default function CustomLabelForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const initialFromState = location.state?.item;
  const { data } = useGet({
    key: ["custom-label", id],
    url: `/sub_admin/custom_labels/${id}`,
    enabled: Boolean(id) && !initialFromState,
  });
  const item = initialFromState || data?.data?.custom_label;
  const initialData = item
    ? {
        ...item,
        name_ar: item.names?.ar || item.name?.ar || item.name || "",
        name_en: item.names?.en || item.name?.en || "",
        status: item.status !== false,
      }
    : { status: true };

  return (
    <AddPage
      title="Custom Label"
      apiUrl="/sub_admin/custom_labels"
      queryKey="custom-labels"
      method={id ? "PUT" : "POST"}
      initialData={initialData}
      fields={[
        {
          name: "name_ar",
          label: "Name (Arabic)",
          required: true,
          placeholder: "تخفيض خاص",
        },
        {
          name: "name_en",
          label: "Name (English)",
          placeholder: "Special Offer",
        },
        {
          name: "status",
          label: "Active",
          type: "switch",
          required: true,
        },
      ]}
      transformPayload={(values) => {
        const name = { ar: values.name_ar.trim() };
        if (values.name_en?.trim()) name.en = values.name_en.trim();
        return { name, status: Boolean(values.status) };
      }}
      onSuccessAction={() => navigate("/custom-labels")}
    />
  );
}
