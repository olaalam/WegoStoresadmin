import { useLocation, useNavigate, useParams } from "react-router-dom";
import AddPage from "@/components/AddPage";
import { useGet } from "@/hooks/useGet";

export default function TaxForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const initialFromState = location.state?.item;

  const { data } = useGet({
    key: ["tax", id],
    url: `/sub_admin/taxes/${id}`,
    enabled: Boolean(id) && !initialFromState,
  });

  const raw = initialFromState || data?.data?.tax;
  const initialData = raw
    ? {
        ...raw,
        name_ar: raw.names?.ar || raw.localized_name || raw.name || "",
        name_en: raw.names?.en || "",
      }
    : undefined;

  const fields = [
    { name: "name_ar", label: "Name (Arabic)", required: true, placeholder: "ضريبة القيمة المضافة" },
    { name: "name_en", label: "Name (English)", required: false, placeholder: "VAT" },
    { name: "amount", label: "Amount", type: "number", required: true, placeholder: "14" },
    {
      name: "type",
      label: "Type",
      type: "select",
      required: true,
      options: [
        { label: "Percentage", value: "percentage" },
        { label: "Value", value: "value" },
      ],
    },
    { name: "status", label: "Active", type: "switch", required: false },
  ];

  return (
    <AddPage
      title="Tax"
      apiUrl="/sub_admin/taxes"
      queryKey="taxes"
      method={id ? "PUT" : "POST"}
      fields={fields}
      initialData={initialData}
      transformPayload={(values) => {
        const nameObj = { ar: values.name_ar };
        if (values.name_en?.trim()) nameObj.en = values.name_en.trim();
        return {
          name: nameObj,
          amount: Number(values.amount),
          type: values.type,
          status: values.status !== undefined ? Boolean(values.status) : true,
        };
      }}
      onSuccessAction={() => navigate("/taxes")}
    />
  );
}
