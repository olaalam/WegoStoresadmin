import { useMemo } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import AddPage from "@/components/AddPage";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";

export default function CustomerForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { language } = useI18n();
  const initialFromState = location.state?.item;

  const { data } = useGet({
    key: ["customer", id, language],
    url: `/sub_admin/customers/${id}`,
    params: { lang: language },
    enabled: Boolean(id) && !initialFromState,
  });

  const initialData = initialFromState || data?.data?.customer;

  const { data: listsData } = useGet({
    key: ["customers-lists", language],
    url: "/sub_admin/customers/lists",
    params: { lang: language },
  });

  const fields = useMemo(() => [
    {
      name: "name",
      label: "Name",
      requiredWhen: (_values, isEdit) => !isEdit,
      placeholder: "Mona",
    },
    {
      name: "phone",
      label: "Phone",
      requiredWhen: (_values, isEdit) => !isEdit,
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
      required: false,
      placeholder: "mona@example.com",
    },
    {
      name: "password",
      label: id ? "Password (leave blank to keep current)" : "Password",
      type: "password",
      required: false,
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
      name: "address",
      label: "Address",
      type: "textarea",
      required: false,
    },
    {
      name: "country",
      label: "Country",
      required: false,
      placeholder: "Egypt",
    },
    {
      name: "city_id",
      label: "City",
      type: "select",
      required: false,
      options: [
        { value: "", label: "No city" },
        ...(listsData?.data?.cities ?? []).map((city) => ({
          value: String(city.id),
          label: city.name,
        })),
      ],
    },
    {
      name: "groupId",
      label: "Customer Group",
      type: "select",
      required: false,
      options: [
        { value: "", label: "No group" },
        ...(listsData?.data?.customer_groups ?? []).map((group) => ({
          value: String(group.id),
          label: group.name,
        })),
      ],
    },
    {
      name: "note",
      label: "Note",
      type: "textarea",
      required: false,
    },
    {
      name: "image",
      label: "Profile Image",
      type: "file",
      accept: "image/*",
      required: false,
    },
  ], [id, listsData]);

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
          whats_app: values.whats_app?.trim() || null,
          email: values.email?.trim() || null,
          address: values.address?.trim() || null,
          country: values.country?.trim() || null,
          city_id: values.city_id || null,
          note: values.note?.trim() || null,
          groupId: values.groupId || null,
          order_num: values.order_num !== "" && values.order_num !== undefined ? Number(values.order_num) : 0,
          order_sum: values.order_sum !== "" && values.order_sum !== undefined ? Number(values.order_sum) : 0,
        };
        if (values.name?.trim()) payload.name = values.name.trim();
        if (values.phone?.trim()) payload.phone = values.phone.trim();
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
