import { useState } from "react";
import { useNavigate } from "react-router-dom";
import GenericDataTable from "@/components/GenericDataTable";
import { Badge } from "@/components/ui/badge";
import { useGet } from "@/hooks/useGet";

export default function RolesList() {
  const navigate = useNavigate();
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });

  const { data, isLoading } = useGet({
    key: ["roles", pagination.pageIndex, pagination.pageSize],
    url: "/sub_admin/roles",
    params: {
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
    },
  });

  const roles = data?.data?.roles || [];
  const totalPages = data?.data?.pagination?.totalPages || 1;

  const columns = [
    { accessorKey: "name", header: "Role Name" },
    {
      accessorKey: "permissions",
      header: "Permissions",
      cell: ({ row }) => {
        const perms = row.original.permissions || [];
        if (!perms.length) return <span className="text-muted-foreground">None</span>;
        return (
          <div className="flex flex-wrap gap-1">
            {perms.slice(0, 4).map((p, idx) => (
              <Badge key={p.id || idx} variant="secondary" className="text-xs">
                {p.permission} ({p.actions?.length || 0})
              </Badge>
            ))}
            {perms.length > 4 && (
              <Badge variant="outline" className="text-xs">
                +{perms.length - 4} more
              </Badge>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <GenericDataTable
      title="Roles & Permissions"
      columns={columns}
      data={roles}
      isLoading={isLoading}
      queryKey="roles"
      deleteApiUrl="/sub_admin/roles"
      bulkDeleteApiUrl="/sub_admin/roles/bulk"
      pagination={pagination}
      setPagination={setPagination}
      pageCount={totalPages}
      onAdd={() => navigate("/roles/add")}
      onEdit={(item) =>
        navigate(`/roles/edit/${item.id}`, { state: { item } })
      }
    />
  );
}
