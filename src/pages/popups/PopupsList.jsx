import { useState } from "react";
import { useNavigate } from "react-router-dom";
import GenericDataTable from "@/components/GenericDataTable";
import EditableImageCell from "@/components/EditableImageCell";
import { useGet } from "@/hooks/useGet";

export default function PopupsList() {
  const navigate = useNavigate();
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
  const [search, setSearch] = useState("");

  const { data, isLoading } = useGet({
    key: ["popups", pagination.pageIndex, pagination.pageSize, search],
    url: "/sub_admin/popups",
    params: {
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
      ...(search.trim() ? { search: search.trim() } : {}),
    },
  });

  const popups = data?.data?.popups || [];
  const totalPages = data?.data?.pagination?.totalPages || 1;

  const columns = [
    {
      accessorKey: "image",
      header: "Image",
      cell: ({ row }) => {
        const firstImg = Array.isArray(row.original.image)
          ? row.original.image[0]
          : row.original.image;
        return (
          <EditableImageCell
            src={firstImg}
            alt={row.original.name}
            editUrl={`/sub_admin/popups/${row.original.id}`}
            fieldName="image"
            isArray
            queryKey="popups"
          />
        );
      },
    },
    {
      accessorKey: "name",
      header: "Popup Name",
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
    { accessorKey: "type", header: "Type" },
    {
      id: "target",
      header: "Target",
      cell: ({ row }) =>
        row.original.product?.name ||
        row.original.category?.name ||
        row.original.discount?.name ||
        "—",
    },
    { accessorKey: "link", header: "Link" },
    { accessorKey: "description", header: "Description" },
    { accessorKey: "start_date", header: "Start Date" },
    { accessorKey: "end_date", header: "End Date" },
    { accessorKey: "status", header: "Active" },
  ];

  return (
    <GenericDataTable
      title="Popups"
      columns={columns}
      data={popups}
      isLoading={isLoading}
      queryKey="popups"
      deleteApiUrl="/sub_admin/popups"
      bulkDeleteApiUrl="/sub_admin/popups/bulk"
      pagination={pagination}
      setPagination={setPagination}
      pageCount={totalPages}
      onSearchChange={setSearch}
      onAdd={() => navigate("/popups/add")}
      onEdit={(item) =>
        navigate(`/popups/edit/${item.id}`, { state: { item } })
      }
    />
  );
}
