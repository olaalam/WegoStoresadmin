import { useState } from "react";
import { useNavigate } from "react-router-dom";
import GenericDataTable from "@/components/GenericDataTable";
import { useGet } from "@/hooks/useGet";

const API_URL = "/sub_admin/points-of-sale";

export default function POS() {
  const navigate = useNavigate();
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
  const [search, setSearch] = useState("");

  const { data, isLoading } = useGet({
    key: ["points-of-sale", pagination.pageIndex, pagination.pageSize, search],
    url: API_URL,
    params: {
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
      ...(search.trim() ? { search: search.trim() } : {}),
    },
  });

  const pointsOfSale = data?.data?.items ?? [];
  const totalPages = Math.max(
    1,
    Math.ceil((data?.data?.total ?? 0) / pagination.pageSize)
  );

  const columns = [
    { accessorKey: "name", header: "Name" },
    { accessorKey: "nameAr", header: "Arabic Name" },
    { accessorKey: "branchName", header: "Branch" },
    { accessorKey: "printType", header: "Print Type" },
    { accessorKey: "printerName", header: "Printer Name" },
    { accessorKey: "printerIp", header: "Printer IP" },
    { accessorKey: "status", header: "Status" },
  ];

  return (
    <GenericDataTable
      title="Points of Sale"
      columns={columns}
      data={pointsOfSale}
      isLoading={isLoading}
      queryKey="points-of-sale"
      deleteApiUrl={API_URL}
      pagination={pagination}
      setPagination={setPagination}
      pageCount={totalPages}
      onSearchChange={setSearch}
      onAdd={() => navigate("/pos/add")}
      onEdit={(item) =>
        navigate(`/pos/edit/${item.id}`, { state: { item } })
      }
    />
  );
}