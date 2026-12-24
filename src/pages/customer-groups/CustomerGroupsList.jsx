import { useState } from "react";
import { useNavigate } from "react-router-dom";
import GenericDataTable from "@/components/GenericDataTable";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";

export default function CustomerGroupsList() {
  const navigate = useNavigate();
  const { language } = useI18n();
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
  const [search, setSearch] = useState("");

  const { data, isLoading } = useGet({
    key: ["customer-groups", pagination.pageIndex, pagination.pageSize, search, language],
    url: "/sub_admin/customer-groups",
    params: {
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
      lang: language,
      ...(search.trim() ? { search: search.trim() } : {}),
    },
  });

  const groups =
    data?.data?.customer_groups ||
    data?.data?.groups ||
    data?.data?.items ||
    [];
  const totalPages = data?.data?.pagination?.totalPages || 1;

  const columns = [
    { accessorKey: "name", header: "Name" },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => row.original.status || "-",
    },
    {
      accessorKey: "customers",
      header: "Customers",
      cell: ({ row }) =>
        row.original.customerIds?.length ??
        row.original.customers?.length ??
        0,
    },
  ];

  return (
    <GenericDataTable
      title="Customer Groups"
      columns={columns}
      data={groups}
      isLoading={isLoading}
      queryKey="customer-groups"
      deleteApiUrl="/sub_admin/customer-groups"
      bulkDeleteApiUrl="/sub_admin/customer-groups/bulk"
      pagination={pagination}
      setPagination={setPagination}
      pageCount={totalPages}
      onSearchChange={setSearch}
      onAdd={() => navigate("/customer-groups/add")}
      onEdit={(item) =>
        navigate(`/customer-groups/edit/${item.id}`, {
          state: { item },
        })
      }
    />
  );
}
