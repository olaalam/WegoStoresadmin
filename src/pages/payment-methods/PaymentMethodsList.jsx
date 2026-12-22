import { useState } from "react";
import { useNavigate } from "react-router-dom";
import GenericDataTable from "@/components/GenericDataTable";
import EditableImageCell from "@/components/EditableImageCell";
import { useGet } from "@/hooks/useGet";

const formatLocalizedText = (val) => {
  if (!val) return "—";
  if (typeof val === "string") return val;
  if (Array.isArray(val)) return val.filter(Boolean).join(" / ") || "—";
  if (typeof val === "object") {
    return (
      [val.en, val.ar].filter(Boolean).join(" / ") ||
      Object.values(val).filter(Boolean).join(" / ") ||
      "—"
    );
  }
  return String(val);
};

export default function PaymentMethodsList() {
  const navigate = useNavigate();
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
  const [search, setSearch] = useState("");

  const { data, isLoading } = useGet({
    key: ["payment-methods", pagination.pageIndex, pagination.pageSize, search],
    url: "/sub_admin/payment_methods",
    params: {
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
      ...(search.trim() ? { search: search.trim() } : {}),
    },
  });

  const paymentMethods = data?.data?.payment_methods || [];
  const totalPages = data?.data?.pagination?.totalPages || 1;

  const columns = [
    {
      accessorKey: "icon",
      header: "Icon",
      cell: ({ row }) => (
        <EditableImageCell
          src={row.original.icon}
          alt="icon"
          editUrl={`/sub_admin/payment_methods/${row.original.id}`}
          fieldName="icon"
          queryKey="payment-methods"
          className="object-contain bg-white p-0.5"
        />
      ),
    },
    {
      accessorKey: "name",
      header: "Name",
      cell: ({ row }) => formatLocalizedText(row.original.name),
    },
    {
      accessorKey: "description",
      header: "Description",
      cell: ({ row }) => formatLocalizedText(row.original.description),
    },
    { accessorKey: "status", header: "Status" },
  ];

  return (
    <GenericDataTable
      title="Payment Methods"
      columns={columns}
      data={paymentMethods}
      isLoading={isLoading}
      queryKey="payment-methods"
      editApiUrl="/sub_admin/payment_methods"
      deleteApiUrl="/sub_admin/payment_methods"
      bulkDeleteApiUrl="/sub_admin/payment_methods/bulk"
      pagination={pagination}
      setPagination={setPagination}
      pageCount={totalPages}
      onSearchChange={setSearch}
      onAdd={() => navigate("/payment-methods/add")}
      onEdit={(item) =>
        navigate(`/payment-methods/edit/${item.id}`, { state: { item } })
      }
    />
  );
}

