import { useState } from "react";
import { useNavigate } from "react-router-dom";
import GenericDataTable from "@/components/GenericDataTable";
import { Badge } from "@/components/ui/badge";
import { useGet } from "@/hooks/useGet";

export default function FlashDiscountsList() {
  const navigate = useNavigate();
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
  const [search, setSearch] = useState("");

  const { data, isLoading } = useGet({
    key: ["flash-discounts", pagination.pageIndex, pagination.pageSize, search],
    url: "/sub_admin/flash_discounts",
    params: {
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
      ...(search.trim() ? { search: search.trim() } : {}),
    },
  });

  const flashDiscounts = data?.data?.flash_discounts || [];
  const totalPages = data?.data?.pagination?.totalPages || 1;

  const columns = [
    {
      accessorKey: "name",
      header: "Flash Discount",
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
    {
      accessorKey: "start_date",
      header: "Start Date",
      cell: ({ row }) =>
        row.original.start_date
          ? new Date(row.original.start_date).toLocaleDateString()
          : "—",
    },
    {
      accessorKey: "end_date",
      header: "End Date",
      cell: ({ row }) =>
        row.original.end_date
          ? new Date(row.original.end_date).toLocaleDateString()
          : "—",
    },
    { accessorKey: "status", header: "Status" },
  ];

  return (
    <GenericDataTable
      title="Flash Discounts"
      columns={columns}
      data={flashDiscounts}
      isLoading={isLoading}
      queryKey="flash-discounts"
      editApiUrl="/sub_admin/flash_discounts"
      deleteApiUrl="/sub_admin/flash_discounts"
      bulkDeleteApiUrl="/sub_admin/flash_discounts/bulk"
      pagination={pagination}
      setPagination={setPagination}
      pageCount={totalPages}
      onSearchChange={setSearch}
      onAdd={() => navigate("/flash-discounts/add")}
      onEdit={(item) =>
        navigate(`/flash-discounts/edit/${item.id}`, { state: { item } })
      }
    />
  );
}
