import { useState } from "react";
import { useNavigate } from "react-router-dom";
import GenericDataTable from "@/components/GenericDataTable";
import { useGet } from "@/hooks/useGet";

export default function StaffList() {
  const navigate = useNavigate();
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
  const [search, setSearch] = useState("");

  const { data, isLoading } = useGet({
    key: ["staff", pagination.pageIndex, pagination.pageSize, search],
    url: "/sub_admin/staff",
    params: {
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
      ...(search.trim() ? { search: search.trim() } : {}),
    },
  });

  const staff = data?.data?.staff || [];
  const totalPages = data?.data?.pagination?.totalPages || 1;

  const columns = [
    { accessorKey: "name", header: "Name" },
    { accessorKey: "email", header: "Email" },
    { accessorKey: "phone", header: "Phone" },
    { accessorKey: "role_name", header: "Role" },
  ];

  return (
    <GenericDataTable
      title="Staff"
      columns={columns}
      data={staff}
      isLoading={isLoading}
      queryKey="staff"
      deleteApiUrl="/sub_admin/staff"
      bulkDeleteApiUrl="/sub_admin/staff/bulk"
      pagination={pagination}
      setPagination={setPagination}
      pageCount={totalPages}
      onSearchChange={setSearch}
      onAdd={() => navigate("/staff/add")}
      onEdit={(item) =>
        navigate(`/staff/edit/${item.id}`, { state: { item } })
      }
    />
  );
}
