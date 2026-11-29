import { useState } from "react";
import { useNavigate } from "react-router-dom";
import GenericDataTable from "@/components/GenericDataTable";
import { useGet } from "@/hooks/useGet";

export default function CitiesList() {
  const navigate = useNavigate();
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });

  const { data, isLoading } = useGet({
    key: ["cities", pagination.pageIndex, pagination.pageSize],
    url: "/sub_admin/cities",
    params: {
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
    },
  });

  const cities = data?.data?.cities || [];
  const totalPages = data?.data?.pagination?.totalPages || 1;

  const columns = [
    {
      accessorKey: "name",
      header: "City Name",
      cell: ({ row }) =>
        Array.isArray(row.original.name)
          ? row.original.name.join(" / ")
          : row.original.name,
    },
    { accessorKey: "status", header: "Status" },
  ];

  return (
    <GenericDataTable
      title="Cities"
      columns={columns}
      data={cities}
      isLoading={isLoading}
      queryKey="cities"
      editApiUrl="/sub_admin/cities"
      deleteApiUrl="/sub_admin/cities"
      bulkDeleteApiUrl="/sub_admin/cities/bulk"
      pagination={pagination}
      setPagination={setPagination}
      pageCount={totalPages}
      onAdd={() => navigate("/cities/add")}
      onEdit={(item) =>
        navigate(`/cities/edit/${item.id}`, { state: { item } })
      }
    />
  );
}
