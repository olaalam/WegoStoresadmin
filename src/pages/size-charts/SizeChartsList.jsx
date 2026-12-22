import { useState } from "react";
import { useNavigate } from "react-router-dom";
import GenericDataTable from "@/components/GenericDataTable";
import { useGet } from "@/hooks/useGet";

export default function SizeChartsList() {
  const navigate = useNavigate();
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
  const [search, setSearch] = useState("");

  const { data, isLoading } = useGet({
    key: ["size-charts", pagination.pageIndex, pagination.pageSize, search],
    url: "/sub_admin/size_charts",
    params: {
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
      ...(search.trim() ? { search: search.trim() } : {}),
    },
  });

  return (
    <GenericDataTable
      title="Size Charts"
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
        { accessorKey: "fit_type", header: "Fit" },
        { accessorKey: "stretch_type", header: "Stretch" },
        {
          accessorKey: "measurement_points",
          header: "Measurements",
          cell: ({ row }) => row.original.measurement_points?.length || 0,
        },
      ]}
      data={data?.data?.size_charts || []}
      isLoading={isLoading}
      queryKey="size-charts"
      deleteApiUrl="/sub_admin/size_charts"
      bulkDeleteApiUrl="/sub_admin/size_charts/bulk-delete"
      bulkDeleteMethod="post"
      pagination={pagination}
      setPagination={setPagination}
      pageCount={data?.data?.pagination?.totalPages || 1}
      onSearchChange={setSearch}
      onAdd={() => navigate("/size-charts/add")}
      onEdit={(item) =>
        navigate(`/size-charts/edit/${item.id}`, { state: { item } })
      }
    />
  );
}
