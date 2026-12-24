import { useMemo } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import AddPage from "@/components/AddPage";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";

export default function CustomerGroupForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { language } = useI18n();
  const initialFromState = location.state?.item;

  const { data: groupData } = useGet({
    key: ["customer-group", id, language],
    url: `/sub_admin/customer-groups/${id}`,
    params: { lang: language },
    enabled: Boolean(id) && !initialFromState,
  });

  const { data: customersData } = useGet({
    key: ["customer-group-customers", language],
    url: "/sub_admin/customers",
    params: { lang: language, page: 1, limit: 1000 },
  });

  const group =
    initialFromState ||
    groupData?.data?.customer_group ||
    groupData?.data?.group ||
    groupData?.data?.item ||
    groupData?.data;
  const customers = useMemo(
    () =>
      customersData?.data?.customers ||
      customersData?.data?.items ||
      [],
    [customersData]
  );

  const initialData = useMemo(() => {
    if (!group) return undefined;
    return {
      ...group,
      customerIds:
        group.customerIds ??
        group.customers?.map((customer) => customer.id) ??
        [],
    };
  }, [group]);

  const fields = useMemo(
    () => [
      {
        name: "name",
        label: "Name",
        required: true,
      },
      {
        name: "status",
        label: "Status",
        type: "select",
        required: true,
        options: [
          { value: "active", label: "Active" },
          { value: "inactive", label: "Inactive" },
        ],
      },
      {
        name: "customerIds",
        label: "Customers",
        type: "multi-select",
        required: false,
        fullWidth: true,
        options: customers.map((customer) => ({
          value: String(customer.id),
          label: `${customer.name} (${customer.phone})`,
        })),
      },
    ],
    [customers]
  );

  return (
    <AddPage
      title="Customer Group"
      apiUrl="/sub_admin/customer-groups"
      queryKey="customer-groups"
      method={id ? "PUT" : "POST"}
      fields={fields}
      initialData={initialData}
      transformPayload={(values) => ({
        name: values.name?.trim(),
        status: values.status,
        customerIds: (values.customerIds ?? []).map((customerId) =>
          String(customerId)
        ),
      })}
      onSuccessAction={() => navigate("/customer-groups")}
    />
  );
}
