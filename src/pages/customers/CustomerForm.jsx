import { useLocation, useNavigate, useParams } from "react-router-dom";
import AddPage from "@/components/AddPage";
import { useGet } from "@/hooks/useGet";

export default function CustomerForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const initialFromState = location.state?.item;

  const { data } = useGet({
    key: ["customer", id],
    url: `/sub_admin/customers/${id}`,
    enabled: Boolean(id) && !initialFromState,
  });

  const initialData = initialFromState || data?.data?.customer;

  const fields = [
    { name: "name", label: "Name", required: true, placeholder: "Mona" },
    {
      name: "phone",
      label: "Phone",
      required: true,
      placeholder: "+201099999999",
    },
    {
      name: "whats_app",
      label: "WhatsApp",
      required: false,
      placeholder: "201099999999",
    },
    {
      name: "email",
      label: "Email",
      type: "email",
      required: true,
      placeholder: "mona@example.com",
    },
    {
      name: "password",
      label: id ? "Password (leave blank to keep current)" : "Password",
      type: "password",
      required: !id,
      placeholder: "Minimum 6 characters",
    },
    {
      name: "order_num",
      label: "Order Count",
      type: "number",
      required: false,
      placeholder: "0",
    },
    {
      name: "order_sum",
      label: "Order Sum",
      type: "number",
      required: false,
      placeholder: "0",
    },
    {
      name: "image",
      label: "Profile Image",
      type: "file",
      accept: "image/*",
      required: false,
    },
  ];

  return (
    <AddPage
      title="Customer"
      apiUrl="/sub_admin/customers"
      queryKey="customers"
      method={id ? "PUT" : "POST"}
      fields={fields}
      initialData={initialData}
      transformPayload={(values) => {
        const payload = {
          name: values.name,
          phone: values.phone,
          whats_app: values.whats_app?.trim() || null,
          email: values.email,
          order_num: values.order_num !== "" && values.order_num !== undefined ? Number(values.order_num) : 0,
          order_sum: values.order_sum !== "" && values.order_sum !== undefined ? Number(values.order_sum) : 0,
        };
        if (values.password?.trim()) {
          payload.password = values.password;
        }
        if (values.image instanceof File || (typeof values.image === "string" && values.image.trim())) {
          payload.image = values.image;
        }
        return payload;
      }}
      onSuccessAction={() => navigate("/customers")}
    />
  );
}
