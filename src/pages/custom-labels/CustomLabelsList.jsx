import { useState } from "react";
import { useNavigate } from "react-router-dom";
import GenericDataTable from "@/components/GenericDataTable";
import { useGet } from "@/hooks/useGet";

export default function CustomLabelsList() {
  const navigate = useNavigate();
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
  const [search, setSearch] = useState("");

  const { data, isLoading } = useGet({
    key: ["custom-labels", pagination.pageIndex, pagination.pageSize, search],
    url: "/sub_admin/custom_labels",
    params: {
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
      ...(search.trim() ? { search: search.trim() } : {}),
    },
  });

  return (
    <GenericDataTable
      title="Custom Labels"
      columns={[
        {
          accessorKey: "name",
          header: "Name",
          cell: ({ row }) => (
            <div>
              <div className="font-semibold">{row.original.name}</div>
              {row.original.names?.en && (
                <div className="text-xs text-muted-foreground">
                  {row.original.names.en}
                </div>
              )}
            </div>
          ),
        },
        { accessorKey: "status", header: "Status" },
      ]}
      data={data?.data?.custom_labels || []}
      isLoading={isLoading}
      queryKey="custom-labels"
      editApiUrl="/sub_admin/custom_labels"
      deleteApiUrl="/sub_admin/custom_labels"
      bulkDeleteApiUrl="/sub_admin/custom_labels/bulk-delete"
      bulkDeleteMethod="post"
      pagination={pagination}
      setPagination={setPagination}
      pageCount={data?.data?.pagination?.totalPages || 1}
      onSearchChange={setSearch}
      onAdd={() => navigate("/custom-labels/add")}
      onEdit={(item) =>
        navigate(`/custom-labels/edit/${item.id}`, { state: { item } })
      }
    />
  );
}
