import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, X } from "lucide-react";
import GenericDataTable from "@/components/GenericDataTable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";

export default function RolesList() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
  const [search, setSearch] = useState("");
  const [selectedRole, setSelectedRole] = useState(null);

  const { data, isLoading } = useGet({
    key: ["roles", pagination.pageIndex, pagination.pageSize, search],
    url: "/sub_admin/roles",
    params: {
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
      ...(search.trim() ? { search: search.trim() } : {}),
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
        return (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={() => setSelectedRole(row.original)}
          >
            <Eye className="h-3.5 w-3.5" />
            {t("View (")}{perms.length})
          </Button>
        );
      },
    },
  ];

  return (
    <>
      <GenericDataTable
        title="Roles & Permissions"
        columns={columns}
        data={roles}
        isLoading={isLoading}
        queryKey="roles"
        deleteApiUrl="/sub_admin/roles"
        bulkDeleteApiUrl="/sub_admin/roles/bulk"
        supportsDeleteChildren
        pagination={pagination}
        setPagination={setPagination}
        pageCount={totalPages}
        onSearchChange={setSearch}
        onAdd={() => navigate("/roles/add")}
        onEdit={(item) =>
          navigate(`/roles/edit/${item.id}`, { state: { item } })
        }
      />

      {selectedRole && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setSelectedRole(null)}
        >
          <div
            className="w-full max-w-xl rounded-2xl border bg-background p-6 shadow-xl space-y-5 max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b pb-3 flex-wrap gap-2">
              <div>
                <h3 className="text-lg font-bold">
                  {t("Permissions —")}{" "}{selectedRole.name}
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {t("Assigned modules and allowed actions for this role.")}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setSelectedRole(null)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            {Array.isArray(selectedRole.permissions) &&
            selectedRole.permissions.length > 0 ? (
              <div className="space-y-3">
                {selectedRole.permissions.map((perm, idx) => (
                  <div
                    key={perm.id || idx}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border bg-muted/20 p-3.5"
                  >
                    <span className="font-semibold text-sm">
                      {perm.permission}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {Array.isArray(perm.actions) &&
                      perm.actions.length > 0 ? (
                        perm.actions.map((act) => (
                          <Badge
                            key={act}
                            variant="secondary"
                            className="text-xs capitalize"
                          >
                            {act}
                          </Badge>
                        ))
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          {t("No actions")}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
                {t("No permissions assigned to this role.")}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-3 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={() => setSelectedRole(null)}
              >
                {t("Close")}
              </Button>
              <Button
                type="button"
                onClick={() => {
                  const roleToEdit = selectedRole;
                  setSelectedRole(null);
                  navigate(`/roles/edit/${roleToEdit.id}`, {
                    state: { item: roleToEdit },
                  });
                }}
              >
                {t("Edit Role")}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
