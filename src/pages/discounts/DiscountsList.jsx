import { useState } from "react";
import { useNavigate } from "react-router-dom";
import GenericDataTable from "@/components/GenericDataTable";
import { Badge } from "@/components/ui/badge";
import { useGet } from "@/hooks/useGet";

export default function DiscountsList() {
  const navigate = useNavigate();
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
  const [search, setSearch] = useState("");

  const { data, isLoading } = useGet({
    key: ["discounts", pagination.pageIndex, pagination.pageSize, search],
    url: "/sub_admin/discounts",
    params: {
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
      ...(search.trim() ? { search: search.trim() } : {}),
    },
  });

  const discounts = data?.data?.discounts || [];
  const totalPages = data?.data?.pagination?.totalPages || 1;

  const columns = [
    {
      accessorKey: "name",
      header: "Discount Name",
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
    { accessorKey: "amount", header: "Amount" },
    {
      accessorKey: "type",
      header: "Type",
      cell: ({ row }) => (
        <Badge variant="outline" className="capitalize">
          {row.original.type}
        </Badge>
      ),
    },
    { accessorKey: "status", header: "Status" },
  ];

  return (
    <GenericDataTable
      title="Discounts"
      columns={columns}
      data={discounts}
      isLoading={isLoading}
      queryKey="discounts"
      editApiUrl="/sub_admin/discounts"
      deleteApiUrl="/sub_admin/discounts"
      bulkDeleteApiUrl="/sub_admin/discounts/bulk"
      pagination={pagination}
      setPagination={setPagination}
      pageCount={totalPages}
      onSearchChange={setSearch}
      onAdd={() => navigate("/discounts/add")}
      onEdit={(item) =>
        navigate(`/discounts/edit/${item.id}`, { state: { item } })
      }
    />
  );
}
