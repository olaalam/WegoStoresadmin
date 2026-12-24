import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import GenericDataTable from "@/components/GenericDataTable";
import EditableImageCell from "@/components/EditableImageCell";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";

export default function CustomersList() {
  const navigate = useNavigate();
  const { language } = useI18n();
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
  const [search, setSearch] = useState("");

  const { data, isLoading } = useGet({
    key: ["customers", pagination.pageIndex, pagination.pageSize, search, language],
    url: "/sub_admin/customers",
    params: {
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
      lang: language,
      ...(search.trim() ? { search: search.trim() } : {}),
    },
  });

  const customers = data?.data?.customers || [];
  const totalPages = data?.data?.pagination?.totalPages || 1;

  const columns = [
    {
      accessorKey: "image",
      header: "Avatar",
      cell: ({ row }) => (
        <EditableImageCell
          src={row.original.image}
          alt={row.original.name}
          editUrl={`/sub_admin/customers/${row.original.id}`}
          fieldName="image"
          queryKey="customers"
          className="rounded-full"
          fallbackText={row.original.name?.[0]?.toUpperCase() || "?"}
        />
      ),
    },
    { accessorKey: "name", header: "Name" },
    { accessorKey: "email", header: "Email" },
    { accessorKey: "phone", header: "Phone" },
    { accessorKey: "whats_app", header: "WhatsApp" },
    { accessorKey: "country", header: "Country" },
    {
      accessorKey: "city",
      header: "City",
      cell: ({ row }) => row.original.city?.name || "-",
    },
    {
      accessorKey: "group",
      header: "Customer Group",
      cell: ({ row }) =>
        row.original.group?.name ||
        row.original.customer_group?.name ||
        "-",
    },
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
      onSearchChange={setSearch}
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
