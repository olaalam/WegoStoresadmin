import { useLocation, useNavigate, useParams } from "react-router-dom";
import AddPage from "@/components/AddPage";
import { useGet } from "@/hooks/useGet";

export default function BrandForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const initialFromState = location.state?.item;

  const { data } = useGet({
    key: ["brand", id],
    url: `/sub_admin/brands/${id}`,
    enabled: Boolean(id) && !initialFromState,
  });

  const initialData = initialFromState || data?.data?.brand;

  const fields = [
    { name: "name", label: "Brand Name", required: true, placeholder: "Nike" },
    {
      name: "logo",
      label: "Brand Logo",
      type: "file",
      accept: "image/*",
      required: !id,
    },
  ];

  return (
    <AddPage
      title="Brand"
      apiUrl="/sub_admin/brands"
      queryKey="brands"
      method={id ? "PUT" : "POST"}
      fields={fields}
      initialData={initialData}
      useFormData
      transformPayload={(values) => {
        const payload = { name: values.name };
        if (values.logo instanceof File || typeof values.logo === "string") {
          payload.logo = values.logo;
        }
        return payload;
      }}
      onSuccessAction={() => navigate("/brands")}
    />
  );
}
