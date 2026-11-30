import { useLocation, useNavigate, useParams } from "react-router-dom";
import AddPage from "@/components/AddPage";
import { useGet } from "@/hooks/useGet";

export default function FlashDiscountForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const initialFromState = location.state?.item;

  const { data } = useGet({
    key: ["flash-discount", id],
    url: `/sub_admin/flash_discounts/${id}`,
    enabled: Boolean(id) && !initialFromState,
  });

  const raw = initialFromState || data?.data?.flashDiscount;
  const initialData = raw
    ? {
        ...raw,
        name_ar: raw.names?.ar || raw.localized_name || raw.name || "",
        name_en: raw.names?.en || "",
      }
    : undefined;

  const fields = [
    { name: "name_ar", label: "Name (Arabic)", required: true, placeholder: "عرض سريع" },
    { name: "name_en", label: "Name (English)", required: false, placeholder: "Flash Deal" },
    { name: "amount", label: "Amount", type: "number", required: true, placeholder: "25" },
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
    { name: "start_date", label: "Start Date", type: "date", required: true },
    { name: "end_date", label: "End Date", type: "date", required: true },
    { name: "status", label: "Active", type: "switch", required: false },
  ];

  return (
    <AddPage
      title="Flash Discount"
      apiUrl="/sub_admin/flash_discounts"
      queryKey="flash-discounts"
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
          start_date: new Date(values.start_date).toISOString(),
          end_date: new Date(values.end_date).toISOString(),
          status: values.status !== undefined ? Boolean(values.status) : true,
        };
      }}
      onSuccessAction={() => navigate("/flash-discounts")}
    />
  );
}
