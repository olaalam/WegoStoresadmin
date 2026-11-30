import { useLocation, useNavigate, useParams } from "react-router-dom";
import AddPage from "@/components/AddPage";
import { useGet } from "@/hooks/useGet";

export default function WarrantyForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const initialFromState = location.state?.item;

  const { data } = useGet({
    key: ["warranty", id],
    url: `/sub_admin/warranties/${id}`,
    enabled: Boolean(id) && !initialFromState,
  });

  const raw = initialFromState || data?.data?.warranty;
  const initialData = raw
    ? {
        ...raw,
        text_ar: raw.texts?.ar || raw.localized_text || raw.text || "",
        text_en: raw.texts?.en || "",
      }
    : undefined;

  const fields = [
    { name: "text_ar", label: "Text (Arabic)", required: true, placeholder: "ضمان سنة" },
    { name: "text_en", label: "Text (English)", required: false, placeholder: "1 Year Warranty" },
    { name: "period", label: "Period", required: false, placeholder: "12 months" },
    { name: "logo", label: "Logo", type: "file", accept: "image/*", required: false },
  ];

  return (
    <AddPage
      title="Warranty"
      apiUrl="/sub_admin/warranties"
      queryKey="warranties"
      method={id ? "PUT" : "POST"}
      fields={fields}
      initialData={initialData}
      transformPayload={(values) => {
        const textObj = { ar: values.text_ar };
        if (values.text_en?.trim()) textObj.en = values.text_en.trim();
        const payload = {
          text: textObj,
          period: values.period || null,
        };
        if (values.logo instanceof File || typeof values.logo === "string") {
          payload.logo = values.logo;
        }
        return payload;
      }}
      onSuccessAction={() => navigate("/warranties")}
    />
  );
}
