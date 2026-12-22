import { useState } from "react";
import { useNavigate } from "react-router-dom";
import GenericDataTable from "@/components/GenericDataTable";
import EditableImageCell from "@/components/EditableImageCell";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useGet } from "@/hooks/useGet";
import ProductsBulkImport from "@/pages/products/ProductsBulkImport";
import { canAccessRoute } from "@/lib/permissions";
import useAuthStore from "@/store/useAuthStore";
import { useI18n } from "@/i18n/I18nProvider";

const ALL_CATEGORIES = "all";

export default function ProductsList() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const user = useAuthStore((state) => state.user);
  const permissions = useAuthStore((state) => state.permissions);
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState(ALL_CATEGORIES);
  const canDownloadTemplate =
    canAccessRoute(user, permissions, "/products", "view") ||
    canAccessRoute(user, permissions, "/products", "add");
  const canImport = canAccessRoute(user, permissions, "/products", "add");

  const { data, isLoading } = useGet({
    key: [
      "products",
      pagination.pageIndex,
      pagination.pageSize,
      categoryId,
      search,
    ],
    url: "/sub_admin/products",
    params: {
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
      ...(categoryId !== ALL_CATEGORIES ? { category_id: categoryId } : {}),
      ...(search.trim() ? { search: search.trim() } : {}),
    },
  });

  const { data: listsData } = useGet({
    key: ["products-lists"],
    url: "/sub_admin/products/category",
  });

  const products = data?.data?.products || [];
  const totalPages = data?.data?.pagination?.totalPages || 1;
  const categories = listsData?.data?.allCategoriesList|| [];

  const columns = [
    {
      accessorKey: "image",
      header: "Image",
      cell: ({ row }) => (
        <EditableImageCell
          src={row.original.image}
          alt={row.original.name}
          editUrl={`/sub_admin/products/${row.original.id}`}
          fieldName="image"
          queryKey="products"
          className="h-10 w-10"
        />
      ),
    },
    {
      accessorKey: "name",
      header: "Product",
      cell: ({ row }) => (
        <div>
          <div className="font-semibold">{row.original.name}</div>
          {row.original.names?.en && (
            <div className="text-xs text-muted-foreground">
              {row.original.names.en}
            </div>
          )}
        </div>
      ),
    },
    {
      id: "category",
      accessorFn: (row) =>
        [
          row.category?.name,
          row.category?.id,
          row.category_id,
          row.sub_category?.name,
          row.sub_category?.id,
          row.sub_category_id,
        ]
          .filter(Boolean)
          .join(" "),
      header: "Category",
      cell: ({ row }) => row.original.category?.name || "—",
    },
    {
      accessorKey: "brand",
      header: "Brand",
      cell: ({ row }) => row.original.brand?.name || "—",
    },
    { accessorKey: "seller_count", header: "Seller Count" },
    { accessorKey: "is_featured", header: "Featured" },
    { accessorKey: "stock_status", header: "Stock Display" },
    {
      accessorKey: "stock",
      header: "Stock",
      cell: ({ row }) => (
        <Badge variant="outline">{row.original.stock ?? 0}</Badge>
      ),
    },
    {
      accessorKey: "variants",
      header: "Variants",
      cell: ({ row }) => (
        <Badge variant="secondary">
          {row.original.variants?.length || 0}
        </Badge>
      ),
    },
    { accessorKey: "published", header: "Published" },
  ];

  return (
    <GenericDataTable
      title="Products"
      columns={columns}
      data={products}
      isLoading={isLoading}
      queryKey="products"
      editApiUrl="/sub_admin/products"
      deleteApiUrl="/sub_admin/products"
      bulkDeleteApiUrl="/sub_admin/products/bulk"
      supportsDeleteChildren
      pagination={pagination}
      setPagination={setPagination}
      pageCount={totalPages}
      onSearchChange={setSearch}
      filterSlot={
        <div className="w-full sm:w-[240px]">
          <Select
            value={categoryId}
            onValueChange={(value) => {
              setCategoryId(value);
              setPagination((prev) => ({ ...prev, pageIndex: 0 }));
            }}
          >
            <SelectTrigger className="h-10 w-full bg-background">
              <SelectValue placeholder={t("All categories")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_CATEGORIES}>
                {t("All categories")}
              </SelectItem>
              {categories.map((category) => (
                <SelectItem key={category.id} value={String(category.id)}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      }
      headerActions={
        <ProductsBulkImport
          canDownload={canDownloadTemplate}
          canImport={canImport}
        />
      }
      onAdd={() => navigate("/products/add")}
      onEdit={(item) =>
        navigate(`/products/edit/${item.id}`, { state: { item } })
      }
    />
  );
}
