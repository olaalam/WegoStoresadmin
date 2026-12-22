import { useState } from "react";
import { useNavigate } from "react-router-dom";
import GenericDataTable from "@/components/GenericDataTable";
import { useGet } from "@/hooks/useGet";

const formatLocalizedName = (name) => {
  if (!name) return "—";
  if (typeof name === "string") return name;
  if (Array.isArray(name)) return name.filter(Boolean).join(" / ") || "—";
  if (typeof name === "object") {
    return (
      [name.ar, name.en].filter(Boolean).join(" / ") ||
      Object.values(name).filter(Boolean).join(" / ") ||
      "—"
    );
  }
  return String(name);
};

export default function CitiesList() {
  const navigate = useNavigate();
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
  const [search, setSearch] = useState("");

  const { data, isLoading } = useGet({
    key: ["cities", pagination.pageIndex, pagination.pageSize, search],
    url: "/sub_admin/cities",
    params: {
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
      ...(search.trim() ? { search: search.trim() } : {}),
    },
  });

  const cities = data?.data?.cities || [];
  const totalPages = data?.data?.pagination?.totalPages || 1;

  const columns = [
    {
      accessorKey: "name",
      header: "City Name",
      cell: ({ row }) => formatLocalizedName(row.original.name),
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
      supportsDeleteChildren
      pagination={pagination}
      setPagination={setPagination}
      pageCount={totalPages}
      onSearchChange={setSearch}
      onAdd={() => navigate("/cities/add")}
      onEdit={(item) =>
        navigate(`/cities/edit/${item.id}`, { state: { item } })
      }
    />
  );
}