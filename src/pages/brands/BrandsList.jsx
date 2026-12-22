import { useState } from "react";
import { useNavigate } from "react-router-dom";
import GenericDataTable from "@/components/GenericDataTable";
import EditableImageCell from "@/components/EditableImageCell";
import { useGet } from "@/hooks/useGet";

export default function BrandsList() {
  const navigate = useNavigate();
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
  const [search, setSearch] = useState("");

  const { data, isLoading } = useGet({
    key: ["brands", pagination.pageIndex, pagination.pageSize, search],
    url: "/sub_admin/brands",
    params: {
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
      ...(search.trim() ? { search: search.trim() } : {}),
    },
  });

  const brands = data?.data?.brands || [];
  const totalPages = data?.data?.pagination?.totalPages || 1;

  const columns = [
    {
      accessorKey: "logo",
      header: "Logo",
      cell: ({ row }) => (
        <EditableImageCell
          src={row.original.logo}
          alt={row.original.name}
          editUrl={`/sub_admin/brands/${row.original.id}`}
          fieldName="logo"
          queryKey="brands"
          className="object-contain bg-white p-0.5"
        />
      ),
    },
    { accessorKey: "name", header: "Brand Name" },
    { accessorKey: "featured", header: "Featured" },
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
      onSearchChange={setSearch}
      onAdd={() => navigate("/brands/add")}
      onEdit={(item) =>
        navigate(`/brands/edit/${item.id}`, { state: { item } })
      }
    />
  );
}
