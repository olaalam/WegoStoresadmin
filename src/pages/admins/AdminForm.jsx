import { useLocation, useNavigate, useParams } from "react-router-dom";
import AddPage from "@/components/AddPage";
import { useGet } from "@/hooks/useGet";

export default function AdminForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const initialFromState = location.state?.item;

  const { data } = useGet({
    key: ["admin", id],
    url: `/sub_admin/admins/${id}`,
    enabled: Boolean(id) && !initialFromState,
  });

  const { data: listsRes } = useGet({
    key: ["admins-lists"],
    url: "/sub_admin/admins/lists",
  });

  const roleOptions = (listsRes?.data?.roles || []).map((r) => ({
    label: r.name,
    value: r.id,
  }));

  const initialData = initialFromState || data?.data?.admin;

  const fields = [
    { name: "name", label: "Name", required: true, placeholder: "Ahmed Admin" },
    {
      name: "email",
      label: "Email",
      type: "email",
      required: true,
      placeholder: "admin@store.com",
    },
    {
      name: "phone",
      label: "Phone",
      required: true,
      placeholder: "+201012345678",
    },
    {
      name: "password",
      label: id ? "Password (leave blank to keep current)" : "Password",
      type: "password",
      required: !id,
      placeholder: "Minimum 6 characters",
    },
    {
      name: "role_id",
      label: "Role",
      type: "select",
      required: true,
      options: roleOptions,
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
      title="Admin"
      apiUrl="/sub_admin/admins"
      queryKey="admins"
      method={id ? "PUT" : "POST"}
      fields={fields}
      initialData={initialData}
      transformPayload={(values) => {
        const payload = {
          name: values.name,
          email: values.email,
          phone: values.phone,
          role_id: values.role_id,
          status: values.status !== undefined ? Boolean(values.status) : true,
        };
        if (values.password?.trim()) {
          payload.password = values.password;
        }
        return payload;
      }}
      onSuccessAction={() => navigate("/admins")}
    />
  );
}
