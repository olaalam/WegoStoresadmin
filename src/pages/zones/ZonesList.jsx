import { useState } from "react";
import { useNavigate } from "react-router-dom";
import GenericDataTable from "@/components/GenericDataTable";
import { useGet } from "@/hooks/useGet";

const formatLocalizedName = (val) => {
  if (!val) return "—";
  if (typeof val === "string") return val;
  if (Array.isArray(val)) return val.filter(Boolean).join(" / ") || "—";
  if (typeof val === "object") {
    return (
      [val.en, val.ar].filter(Boolean).join(" / ") ||
      Object.values(val).filter(Boolean).join(" / ") ||
      "—"
    );
  }
  return String(val);
};

export default function ZonesList() {
  const navigate = useNavigate();
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
  const [search, setSearch] = useState("");

  const { data, isLoading } = useGet({
    key: ["zones", pagination.pageIndex, pagination.pageSize, search],
    url: "/sub_admin/zones",
    params: {
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
      ...(search.trim() ? { search: search.trim() } : {}),
    },
  });

  const zones = data?.data?.zones || [];
  const totalPages = data?.data?.pagination?.totalPages || 1;

  const columns = [
    {
      accessorKey: "name",
      header: "Zone Name",
      cell: ({ row }) => formatLocalizedName(row.original.name),
    },
    { accessorKey: "city_name", header: "City Name" },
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
      supportsDeleteChildren
      pagination={pagination}
      setPagination={setPagination}
      pageCount={totalPages}
      onSearchChange={setSearch}
      onAdd={() => navigate("/zones/add")}
      onEdit={(item) =>
        navigate(`/zones/edit/${item.id}`, { state: { item } })
      }
    />
  );
}