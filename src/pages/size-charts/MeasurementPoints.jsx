import { useState } from "react";
import { useNavigate } from "react-router-dom";
import GenericDataTable from "@/components/GenericDataTable";
import { useGet } from "@/hooks/useGet";

export default function MeasurementPoints() {
  const navigate = useNavigate();
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
  const [search, setSearch] = useState("");

  const { data, isLoading } = useGet({
    key: ["measurement-points", pagination.pageIndex, pagination.pageSize, search],
    url: "/sub_admin/measurement_points",
    params: {
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
      ...(search.trim() ? { search: search.trim() } : {}),
    },
  });

  return (
    <GenericDataTable
      title="Measurement Points"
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
      ]}
      data={data?.data?.measurement_points || []}
      isLoading={isLoading}
      queryKey="measurement-points"
      deleteApiUrl="/sub_admin/measurement_points"
      bulkDeleteApiUrl="/sub_admin/measurement_points/bulk-delete"
      bulkDeleteMethod="post"
      pagination={pagination}
      setPagination={setPagination}
      pageCount={data?.data?.pagination?.totalPages || 1}
      onSearchChange={setSearch}
      onAdd={() => navigate("/measurement-points/add")}
      onEdit={(item) =>
        navigate(`/measurement-points/edit/${item.id}`, {
          state: { item },
        })
      }
    />
  );
}
