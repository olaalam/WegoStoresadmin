import { useLocation, useNavigate, useParams } from "react-router-dom";
import AddPage from "@/components/AddPage";
import { useGet } from "@/hooks/useGet";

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

export default function PaymentMethodForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const initialFromState = location.state?.item;

  const { data } = useGet({
    key: ["payment-method", id],
    url: `/sub_admin/payment_methods/${id}`,
    enabled: Boolean(id) && !initialFromState,
  });

  const raw = initialFromState || data?.data?.paymentMethod;
  const initialData = raw
    ? {
        ...raw,
        name_en: extractLocalizedPart(raw.name, ["en"], 0),
        name_ar: extractLocalizedPart(raw.name, ["ar"], 1),
        description: extractLocalizedPart(raw.description, ["en", "ar"], 0),
      }
    : undefined;

  const fields = [
    {
      name: "name_en",
      label: "Name (Primary / EN)",
      required: true,
      placeholder: "Cash",
    },
    {
      name: "name_ar",
      label: "Name (Secondary / AR)",
      required: false,
      placeholder: "كاش",
    },
    {
      name: "icon",
      label: "Icon Image",
      type: "file",
      accept: "image/*",
      required: !id,
    },
    {
      name: "description",
      label: "Description",
      type: "textarea",
      fullWidth: true,
      required: false,
      placeholder: "Payment method description...",
    },
    {
      name: "status",
      label: "Active",
      type: "switch",
      required: false,
    },
  ];

  return (
    <AddPage
      title="Payment Method"
      apiUrl="/sub_admin/payment_methods"
      queryKey="payment-methods"
      method={id ? "PUT" : "POST"}
      fields={fields}
      initialData={initialData}
      transformPayload={(values) => {
        const names = [values.name_en.trim()];
        if (values.name_ar?.trim()) names.push(values.name_ar.trim());
        const payload = {
          name: names,
          description: values.description || null,
          status: values.status !== undefined ? Boolean(values.status) : true,
        };
        if (values.icon instanceof File || typeof values.icon === "string") {
          payload.icon = values.icon;
        }
        return payload;
      }}
      onSuccessAction={() => navigate("/payment-methods")}
    />
  );
}
