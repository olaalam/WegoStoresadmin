import { useState } from "react";
import { useNavigate } from "react-router-dom";
import GenericDataTable from "@/components/GenericDataTable";
import { useGet } from "@/hooks/useGet";

export default function ZonesList() {
  const navigate = useNavigate();
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });

  const { data, isLoading } = useGet({
    key: ["zones", pagination.pageIndex, pagination.pageSize],
    url: "/sub_admin/zones",
    params: {
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
    },
  });

  const zones = data?.data?.zones || [];
  const totalPages = data?.data?.pagination?.totalPages || 1;

  const columns = [
    {
      accessorKey: "name",
      header: "Zone Name",
      cell: ({ row }) =>
        Array.isArray(row.original.name)
          ? row.original.name.join(" / ")
          : row.original.name,
    },
    { accessorKey: "city_id", header: "City ID" },
    { accessorKey: "status", header: "Status" },
  ];

  return (
    <GenericDataTable
      title="Zones"
      columns={columns}
      data={zones}
      isLoading={isLoading}
      queryKey="zones"
      editApiUrl="/sub_admin/zones"
      deleteApiUrl="/sub_admin/zones"
      bulkDeleteApiUrl="/sub_admin/zones/bulk"
      pagination={pagination}
      setPagination={setPagination}
      pageCount={totalPages}
      onAdd={() => navigate("/zones/add")}
      onEdit={(item) =>
        navigate(`/zones/edit/${item.id}`, { state: { item } })
      }
    />
  );
}
