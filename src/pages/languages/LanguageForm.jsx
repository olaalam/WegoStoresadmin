import { useLocation, useNavigate, useParams } from "react-router-dom";
import AddPage from "@/components/AddPage";
import { useGet } from "@/hooks/useGet";

export default function LanguageForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const initialFromState = location.state?.item;

  const { data } = useGet({
    key: ["language", id],
    url: `/sub_admin/languages/${id}`,
    enabled: Boolean(id) && !initialFromState,
  });

  const initialData = initialFromState || data?.data?.language;

  const fields = [
    {
      name: "name",
      label: "Language Code / Name",
      required: true,
      placeholder: "ar / en",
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
      title="Language"
      apiUrl="/sub_admin/languages"
      queryKey="languages"
      method={id ? "PUT" : "POST"}
      fields={fields}
      initialData={initialData}
      transformPayload={(values) => ({
        name: values.name,
        status: values.status !== undefined ? Boolean(values.status) : true,
      })}
      onSuccessAction={() => navigate("/languages")}
    />
  );
}
