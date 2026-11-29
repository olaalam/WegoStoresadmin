import { useState } from "react";
import { useNavigate } from "react-router-dom";
import GenericDataTable from "@/components/GenericDataTable";
import { useGet } from "@/hooks/useGet";

export default function BrandsList() {
  const navigate = useNavigate();
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });

  const { data, isLoading } = useGet({
    key: ["brands", pagination.pageIndex, pagination.pageSize],
    url: "/sub_admin/brands",
    params: {
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
    },
  });

  const brands = data?.data?.brands || [];
  const totalPages = data?.data?.pagination?.totalPages || 1;

  const columns = [
    {
      accessorKey: "logo",
      header: "Logo",
      cell: ({ row }) =>
        row.original.logo ? (
          <img
            src={row.original.logo}
            alt={row.original.name}
            className="h-9 w-9 rounded-lg object-contain border bg-white p-0.5"
          />
        ) : (
          <span className="text-muted-foreground text-xs">—</span>
        ),
    },
    { accessorKey: "name", header: "Brand Name" },
  ];

  return (
    <GenericDataTable
      title="Brands"
      columns={columns}
      data={brands}
      isLoading={isLoading}
      queryKey="brands"
      deleteApiUrl="/sub_admin/brands"
      bulkDeleteApiUrl="/sub_admin/brands/bulk"
      pagination={pagination}
      setPagination={setPagination}
      pageCount={totalPages}
      onAdd={() => navigate("/brands/add")}
      onEdit={(item) =>
        navigate(`/brands/edit/${item.id}`, { state: { item } })
      }
    />
  );
}
