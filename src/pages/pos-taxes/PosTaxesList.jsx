import { useState } from "react";
import { useNavigate } from "react-router-dom";
import GenericDataTable from "@/components/GenericDataTable";
import { Badge } from "@/components/ui/badge";
import { useGet } from "@/hooks/useGet";

export default function PosTaxesList() {
  const navigate = useNavigate();
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });

  const { data, isLoading } = useGet({
    key: ["pos-taxes", pagination.pageIndex, pagination.pageSize],
    url: "/sub_admin/pos-taxes",
    params: {
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
    },
  });

  const items =
    data?.data?.pos_taxes || data?.data?.taxes || data?.data?.items || [];
  const totalPages = data?.data?.pagination?.totalPages || 1;

  const columns = [
    {
      accessorKey: "name",
      header: "Name",
      cell: ({ row }) => {
        const n = row.original.name;
        if (typeof n === "object" && n) {
          return (
            <div>
              <div className="font-semibold">{n.en || n.ar || "—"}</div>
              {n.ar && n.en && (
                <div className="text-xs text-muted-foreground">{n.ar}</div>
              )}
            </div>
          );
        }
        return <span className="font-semibold">{n || "—"}</span>;
      },
    },
    {
      accessorKey: "type",
      header: "Type",
      cell: ({ row }) => (
        <Badge variant="outline" className="capitalize">
          {row.original.type || "—"}
        </Badge>
      ),
    },
    {
      accessorKey: "amount",
      header: "Amount",
      cell: ({ row }) => (
        <span className="font-mono font-semibold">
          {row.original.amount ?? 0}
          {row.original.type === "percentage" ? "%" : ""}
        </span>
      ),
    },
    { accessorKey: "status", header: "Status" },
  ];

  return (
    <GenericDataTable
      title="POS Taxes"
      columns={columns}
      data={items}
      isLoading={isLoading}
      queryKey="pos-taxes"
      editApiUrl="/sub_admin/pos-taxes"
      deleteApiUrl="/sub_admin/pos-taxes"
      pagination={pagination}
      setPagination={setPagination}
      pageCount={totalPages}
      onAdd={() => navigate("/pos-taxes/add")}
      onEdit={(item) =>
        navigate(`/pos-taxes/edit/${item.id}`, { state: { item } })
      }
    />
  );
}
