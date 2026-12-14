import { useState } from "react";
import { useNavigate } from "react-router-dom";
import GenericDataTable from "@/components/GenericDataTable";
import EditableImageCell from "@/components/EditableImageCell";
import { Badge } from "@/components/ui/badge";
import { useGet } from "@/hooks/useGet";
import ProductsBulkImport from "@/pages/products/ProductsBulkImport";
import { canAccessRoute } from "@/lib/permissions";
import useAuthStore from "@/store/useAuthStore";

export default function ProductsList() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const permissions = useAuthStore((state) => state.permissions);
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
  const canDownloadTemplate =
    canAccessRoute(user, permissions, "/products", "view") ||
    canAccessRoute(user, permissions, "/products", "add");
  const canImport = canAccessRoute(user, permissions, "/products", "add");

  const { data, isLoading } = useGet({
    key: ["products", pagination.pageIndex, pagination.pageSize],
    url: "/sub_admin/products",
    params: {
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
    },
  });

  const products = data?.data?.products || [];
  const totalPages = data?.data?.pagination?.totalPages || 1;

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
      accessorKey: "category",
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
