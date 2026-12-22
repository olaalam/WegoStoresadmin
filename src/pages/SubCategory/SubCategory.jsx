import { useState } from "react";
import { useNavigate } from "react-router-dom";
import GenericDataTable from "@/components/GenericDataTable";
import { useGet } from "@/hooks/useGet";

export default function SubCategoriesList() {
  const navigate = useNavigate();
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
  const [search, setSearch] = useState("");

  const { data, isLoading } = useGet({
    key: ["sub_categories", pagination.pageIndex, pagination.pageSize, search],
    url: "/sub_admin/sub_categories",
    params: {
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
      ...(search.trim() ? { search: search.trim() } : {}),
    },
  });

  const subCategories = data?.data?.sub_categories || [];
  const totalPages = data?.data?.pagination?.totalPages || 1;

  const columns = [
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
    { accessorKey: "order_number", header: "Order" },
    { accessorKey: "featured", header: "Featured" },
  ];

  return (
    <GenericDataTable
      title="Sub Categories"
      columns={columns}
      data={subCategories}
      isLoading={isLoading}
      queryKey="sub_categories"
      deleteApiUrl="/sub_admin/sub_categories"
      bulkDeleteApiUrl="/sub_admin/sub_categories/bulk"
      supportsDeleteChildren
      pagination={pagination}
      setPagination={setPagination}
      pageCount={totalPages}
      onSearchChange={setSearch}
      onAdd={() => navigate("/sub_categories/add")}
      onEdit={(item) =>
        navigate(`/sub_categories/edit/${item.id}`, { state: { item } })
      }
    />
  );
}
