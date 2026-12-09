import { useLocation, useNavigate, useParams } from "react-router-dom";
import AddPage from "@/components/AddPage";
import { useGet } from "@/hooks/useGet";

export default function CashAdd() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const initialFromState = location.state?.item;

  const { data } = useGet({
    key: ["cash-settings"],
    url: "/sub_admin/cash",
    enabled: Boolean(id) && !initialFromState,
  });

  const raw = initialFromState || data?.data?.cash || null;
  const isEdit = Boolean(id || raw?.id);

  const initialData = raw
    ? {
        ...raw,
        status: raw.status !== undefined ? Boolean(raw.status) : true,
      }
    : { status: true };

  const fields = [
    {
      name: "name",
      label: "Method Name",
      required: true,
      placeholder: "Cash on Delivery",
    },
    {
      name: "logo",
      label: "Logo",
      type: "file",
      accept: "image/*",
      required: false,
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
      title="Cash Settings"
      apiUrl="/sub_admin/cash"
      queryKey="cash-settings"
      method={isEdit ? "PUT" : "POST"}
      bypassIdInEdit
      fields={fields}
      initialData={initialData}
      transformPayload={(values) => {
        const fd = new FormData();
        fd.append("name", String(values.name || "").trim());
        fd.append(
          "status",
          String(values.status !== undefined ? Boolean(values.status) : true)
        );
        if (values.logo instanceof File) {
          fd.append("logo", values.logo);
        } else if (typeof values.logo === "string" && values.logo.trim()) {
          fd.append("logo", values.logo.trim());
        }
        return fd;
      }}
      onSuccessAction={() => navigate("/cash-settings")}
    />
  );
}
