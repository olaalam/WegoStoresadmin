import { useState } from "react";
import { useNavigate } from "react-router-dom";
import GenericDataTable from "@/components/GenericDataTable";
import EditableImageCell from "@/components/EditableImageCell";
import { useGet } from "@/hooks/useGet";

export default function WarrantiesList() {
  const navigate = useNavigate();
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
  const [search, setSearch] = useState("");

  const { data, isLoading } = useGet({
    key: ["warranties", pagination.pageIndex, pagination.pageSize, search],
    url: "/sub_admin/warranties",
    params: {
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
      ...(search.trim() ? { search: search.trim() } : {}),
    },
  });

  const warranties = data?.data?.warranties || [];
  const totalPages = data?.data?.pagination?.totalPages || 1;

  const columns = [
    {
      accessorKey: "logo",
      header: "Logo",
      cell: ({ row }) => (
        <EditableImageCell
          src={row.original.logo}
          alt="Warranty"
          editUrl={`/sub_admin/warranties/${row.original.id}`}
          fieldName="logo"
          queryKey="warranties"
          className="object-contain bg-white p-0.5"
        />
      ),
    },
    {
      accessorKey: "text",
      header: "Warranty Text",
      cell: ({ row }) => (
        <div>
          <div className="font-semibold">{row.original.text}</div>
          {row.original.texts?.en && (
            <div className="text-xs text-muted-foreground">
              {row.original.texts.en}
            </div>
          )}
        </div>
      ),
    },
    { accessorKey: "period", header: "Period" },
  ];

  return (
    <GenericDataTable
      title="Warranties"
      columns={columns}
      data={warranties}
      isLoading={isLoading}
      queryKey="warranties"
      deleteApiUrl="/sub_admin/warranties"
      bulkDeleteApiUrl="/sub_admin/warranties/bulk"
      pagination={pagination}
      setPagination={setPagination}
      pageCount={totalPages}
      onSearchChange={setSearch}
      onAdd={() => navigate("/warranties/add")}
      onEdit={(item) =>
        navigate(`/warranties/edit/${item.id}`, { state: { item } })
      }
    />
  );
}
