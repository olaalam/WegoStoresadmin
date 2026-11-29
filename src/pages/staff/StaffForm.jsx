import { useLocation, useNavigate, useParams } from "react-router-dom";
import AddPage from "@/components/AddPage";
import { useGet } from "@/hooks/useGet";

export default function StaffForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const initialFromState = location.state?.item;

  const { data } = useGet({
    key: ["staff-member", id],
    url: `/sub_admin/staff/${id}`,
    enabled: Boolean(id) && !initialFromState,
  });

  const { data: listsRes } = useGet({
    key: ["staff-lists"],
    url: "/sub_admin/staff/lists",
  });

  const roleOptions = (listsRes?.data?.roles || []).map((r) => ({
    label: r.name,
    value: r.id,
  }));

  const initialData = initialFromState || data?.data?.staff;

  const fields = [
    { name: "name", label: "Name", required: true, placeholder: "Ali" },
    {
      name: "email",
      label: "Email",
      type: "email",
      required: true,
      placeholder: "ali@store.com",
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
  ];

  return (
    <AddPage
      title="Staff Member"
      apiUrl="/sub_admin/staff"
      queryKey="staff"
      method={id ? "PUT" : "POST"}
      fields={fields}
      initialData={initialData}
      transformPayload={(values) => {
        const payload = {
          name: values.name,
          email: values.email,
          phone: values.phone,
          role_id: values.role_id,
        };
        if (values.password?.trim()) {
          payload.password = values.password;
        }
        return payload;
      }}
      onSuccessAction={() => navigate("/staff")}
    />
  );
}
