import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import GenericDataTable from "@/components/GenericDataTable";
import { useGet } from "@/hooks/useGet";

export default function CustomersList() {
  const navigate = useNavigate();
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });

  const { data, isLoading } = useGet({
    key: ["customers", pagination.pageIndex, pagination.pageSize],
    url: "/sub_admin/customers",
    params: {
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
    },
  });

  const customers = data?.data?.customers || [];
  const totalPages = data?.data?.pagination?.totalPages || 1;

  const columns = [
    {
      accessorKey: "image",
      header: "Avatar",
      cell: ({ row }) =>
        row.original.image ? (
          <img
            src={row.original.image}
            alt={row.original.name}
            className="h-9 w-9 rounded-full object-cover border"
          />
        ) : (
          <div className="h-9 w-9 rounded-full bg-muted flex items-center justify-center text-xs font-semibold">
            {row.original.name?.[0]?.toUpperCase() || "?"}
          </div>
        ),
    },
    { accessorKey: "name", header: "Name" },
    { accessorKey: "email", header: "Email" },
    { accessorKey: "phone", header: "Phone" },
    { accessorKey: "order_num", header: "Orders" },
    { accessorKey: "order_sum", header: "Total Spent" },
  ];

  return (
    <GenericDataTable
      title="Customers"
      columns={columns}
      data={customers}
      isLoading={isLoading}
      queryKey="customers"
      deleteApiUrl="/sub_admin/customers"
      bulkDeleteApiUrl="/sub_admin/customers/bulk"
      pagination={pagination}
      setPagination={setPagination}
      pageCount={totalPages}
      onAdd={() => navigate("/customers/add")}
      onEdit={(item) =>
        navigate(`/customers/edit/${item.id}`, { state: { item } })
      }
      customActions={(item) => (
        <Button
          variant="ghost"
          size="icon"
          title="View Addresses"
          onClick={() => navigate(`/addresses?customer_id=${item.id}`)}
        >
          <MapPin className="h-4 w-4 text-primary" />
        </Button>
      )}
    />
  );
}
