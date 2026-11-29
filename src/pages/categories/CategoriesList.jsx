import { useState } from "react";
import { useNavigate } from "react-router-dom";
import GenericDataTable from "@/components/GenericDataTable";
import { useGet } from "@/hooks/useGet";

export default function CategoriesList() {
  const navigate = useNavigate();
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });

  const { data, isLoading } = useGet({
    key: ["categories", pagination.pageIndex, pagination.pageSize],
    url: "/sub_admin/categories",
    params: {
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
    },
  });

  const categories = data?.data?.categories || [];
  const totalPages = data?.data?.pagination?.totalPages || 1;

  const columns = [
    {
      accessorKey: "icon",
      header: "Icon",
      cell: ({ row }) =>
        row.original.icon ? (
          <img
            src={row.original.icon}
            alt={row.original.name}
            className="h-9 w-9 rounded-lg object-cover border"
          />
        ) : (
          <span className="text-muted-foreground text-xs">—</span>
        ),
    },
    {
      accessorKey: "name",
      header: "Name",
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
    { accessorKey: "order_number", header: "Order" },
  ];

  return (
    <GenericDataTable
      title="Categories"
      columns={columns}
      data={categories}
      isLoading={isLoading}
      queryKey="categories"
      deleteApiUrl="/sub_admin/categories"
      bulkDeleteApiUrl="/sub_admin/categories/bulk"
      pagination={pagination}
      setPagination={setPagination}
      pageCount={totalPages}
      onAdd={() => navigate("/categories/add")}
      onEdit={(item) =>
        navigate(`/categories/edit/${item.id}`, { state: { item } })
      }
    />
  );
}
