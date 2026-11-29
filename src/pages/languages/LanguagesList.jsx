import { useState } from "react";
import { useNavigate } from "react-router-dom";
import GenericDataTable from "@/components/GenericDataTable";
import { useGet } from "@/hooks/useGet";

export default function LanguagesList() {
  const navigate = useNavigate();
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });

  const { data, isLoading } = useGet({
    key: ["languages", pagination.pageIndex, pagination.pageSize],
    url: "/sub_admin/languages",
    params: {
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
    },
  });

  const languages = data?.data?.languages || [];
  const totalPages = data?.data?.pagination?.totalPages || 1;

  const columns = [
    { accessorKey: "name", header: "Language Code / Name" },
    { accessorKey: "status", header: "Status" },
  ];

  return (
    <GenericDataTable
      title="Languages"
      columns={columns}
      data={languages}
      isLoading={isLoading}
      queryKey="languages"
      editApiUrl="/sub_admin/languages"
      deleteApiUrl="/sub_admin/languages"
      bulkDeleteApiUrl="/sub_admin/languages/bulk"
      pagination={pagination}
      setPagination={setPagination}
      pageCount={totalPages}
      onAdd={() => navigate("/languages/add")}
      onEdit={(item) =>
        navigate(`/languages/edit/${item.id}`, { state: { item } })
      }
    />
  );
}
