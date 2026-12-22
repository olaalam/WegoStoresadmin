import { useState } from "react";
import { useNavigate } from "react-router-dom";
import GenericDataTable from "@/components/GenericDataTable";
import { useGet } from "@/hooks/useGet";

export default function AdminsList() {
  const navigate = useNavigate();
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
  const [search, setSearch] = useState("");

  const { data, isLoading } = useGet({
    key: ["admins", pagination.pageIndex, pagination.pageSize, search],
    url: "/sub_admin/admins",
    params: {
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
      ...(search.trim() ? { search: search.trim() } : {}),
    },
  });

  const admins = data?.data?.admins || [];
  const totalPages = data?.data?.pagination?.totalPages || 1;

  const columns = [
    { accessorKey: "name", header: "Name" },
    { accessorKey: "email", header: "Email" },
    { accessorKey: "phone", header: "Phone" },
    { accessorKey: "role_name", header: "Role" },
    { accessorKey: "status", header: "Status" },
  ];

  return (
    <GenericDataTable
      title="Admins"
      columns={columns}
      data={admins}
      isLoading={isLoading}
      queryKey="admins"
      editApiUrl="/sub_admin/admins"
      deleteApiUrl="/sub_admin/admins"
      bulkDeleteApiUrl="/sub_admin/admins/bulk"
      pagination={pagination}
      setPagination={setPagination}
      pageCount={totalPages}
      onSearchChange={setSearch}
      onAdd={() => navigate("/admins/add")}
      onEdit={(item) =>
        navigate(`/admins/edit/${item.id}`, { state: { item } })
      }
    />
  );
}
