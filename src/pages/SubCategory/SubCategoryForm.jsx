import { useLocation, useNavigate, useParams } from "react-router-dom";
import AddPage from "@/components/AddPage";
import { useGet } from "@/hooks/useGet";

export default function SubCategoryForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const initialFromState = location.state?.item;

  const { data } = useGet({
    key: ["sub_category", id],
    url: `/sub_admin/sub_categories/${id}`,
    enabled: Boolean(id) && !initialFromState,
  });

  const { data: selectRes } = useGet({
    key: ["categories-select"],
    url: "/sub_admin/categories/select",
  });

  const categoryOptions = (selectRes?.data?.categories || []).map((category) => ({
    label: category.name,
    value: category.id,
  }));

  const rawSubCategory = initialFromState || data?.data?.sub_category;
  const initialData = rawSubCategory
    ? {
        ...rawSubCategory,
        name_ar:
          rawSubCategory.names?.ar ||
          (typeof rawSubCategory.name === "object"
            ? rawSubCategory.name.ar
            : rawSubCategory.name) ||
          "",
        name_en:
          rawSubCategory.names?.en ||
          (typeof rawSubCategory.name === "object"
            ? rawSubCategory.name.en
            : "") ||
          "",
        category_id:
          (typeof rawSubCategory.category_id === "object"
            ? rawSubCategory.category_id?.id ||
              rawSubCategory.category_id?._id
            : rawSubCategory.category_id) ||
          rawSubCategory.category?.id ||
          rawSubCategory.category?._id ||
          "",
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
      label: "Category",
      type: "select",
      required: true,
      options: categoryOptions,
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
      title="Subcategory"
      apiUrl="/sub_admin/sub_categories"
      queryKey="sub_categories"
      method={id ? "PUT" : "POST"}
      fields={fields}
      initialData={initialData || { featured: false }}
      transformPayload={(values) => {
        const name = { ar: values.name_ar };
        if (values.name_en?.trim()) name.en = values.name_en.trim();

        const payload = {
          name,
          category_id: values.category_id,
          order_number:
            values.order_number !== "" && values.order_number !== undefined
              ? Number(values.order_number)
              : 0,
          featured: Boolean(values.featured),
        };

        if (
          values.banner instanceof File ||
          (typeof values.banner === "string" && values.banner.trim())
        ) {
          payload.banner = values.banner;
        }
        if (
          values.cover_image instanceof File ||
          (typeof values.cover_image === "string" && values.cover_image.trim())
        ) {
          payload.cover_image = values.cover_image;
        }

        return payload;
      }}
      onSuccessAction={() => navigate("/sub_categories")}
    />
  );
}