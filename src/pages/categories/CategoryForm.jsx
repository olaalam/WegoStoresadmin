import { useLocation, useNavigate, useParams } from "react-router-dom";
import AddPage from "@/components/AddPage";
import { useGet } from "@/hooks/useGet";

export default function CategoryForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const initialFromState = location.state?.item;

  const { data } = useGet({
    key: ["category", id],
    url: `/sub_admin/categories/${id}`,
    enabled: Boolean(id) && !initialFromState,
  });

  const { data: selectRes } = useGet({
    key: ["categories-select"],
    url: "/sub_admin/categories/select",
  });
  const { data: sizeChartsRes } = useGet({
    key: ["size-charts-select"],
    url: "/sub_admin/size_charts/select",
  });

  const parentOptions = (selectRes?.data?.categories || [])
    .filter((c) => c.id !== id)
    .map((c) => ({ label: c.name, value: c.id }));
  const sizeChartOptions = (sizeChartsRes?.data?.size_charts || []).map(
    (chart) => ({ label: chart.name, value: chart.id })
  );

  const rawCat = initialFromState || data?.data?.category;
  const initialData = rawCat
    ? {
        ...rawCat,
        name_ar: rawCat.names?.ar || (typeof rawCat.name === "object" ? rawCat.name.ar : rawCat.name) || "",
        name_en: rawCat.names?.en || (typeof rawCat.name === "object" ? rawCat.name.en : "") || "",
        size_chart_id: rawCat.size_chart?.id || rawCat.size_chart_id || "",
      }
    : undefined;

  const fields = [
    {
      name: "name_ar",
      label: "Name (Arabic)",
      required: true,
      placeholder: "إلكترونيات",
    },
    {
      name: "name_en",
      label: "Name (English)",
      required: false,
      placeholder: "Electronics",
    },
    {
      name: "category_id",
      label: "Parent Category (Optional)",
      type: "select",
      required: false,
      options: parentOptions,
    },
    {
      name: "size_chart_id",
      label: "Default Size Chart",
      type: "select",
      required: false,
      options: sizeChartOptions,
    },
    {
      name: "order_number",
      label: "Order Number",
      type: "number",
      required: false,
      placeholder: "0",
    },
    { name: "featured", label: "Featured", type: "switch", required: true },
    {
      name: "banner",
      label: "Banner",
      type: "file",
      accept: "image/*",
      required: false,
    },
    {
      name: "cover_image",
      label: "Cover Image",
      type: "file",
      accept: "image/*",
      required: false,
    },
  ];

  return (
    <AddPage
      title="Category"
      apiUrl="/sub_admin/categories"
      queryKey="categories"
      method={id ? "PUT" : "POST"}
      fields={fields}
      initialData={initialData || { featured: false }}
      transformPayload={(values) => {
        const nameObj = { ar: values.name_ar };
        if (values.name_en?.trim()) nameObj.en = values.name_en.trim();

        const payload = {
          name: nameObj,
          order_number:
            values.order_number !== "" && values.order_number !== undefined
              ? Number(values.order_number)
              : 0,
          featured: Boolean(values.featured),
        };

        if (values.category_id) payload.category_id = values.category_id;
        payload.size_chart_id = values.size_chart_id || null;
        if (values.banner instanceof File || (typeof values.banner === "string" && values.banner.trim())) payload.banner = values.banner;
        if (values.cover_image instanceof File || (typeof values.cover_image === "string" && values.cover_image.trim())) payload.cover_image = values.cover_image;

        return payload;
      }}
      onSuccessAction={() => navigate("/categories")}
    />
  );
}
