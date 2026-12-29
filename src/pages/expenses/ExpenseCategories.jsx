import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import GenericDataTable from "@/components/GenericDataTable";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";

const API_URL = "/sub_admin/expense-categories";
const QUERY_KEY = "expense-categories";

export default function ExpenseCategories() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();

  const [pagination, setPagination] = useState({
    pageIndex: location.state?.pageIndex ?? 0,
    pageSize: Number(localStorage.getItem("tablePageSize")) || 10,
  });
  const [search, setSearch] = useState("");

  const params = {
    page: pagination.pageIndex + 1,
    limit: pagination.pageSize,
    ...(search.trim() ? { search: search.trim() } : {}),
  };

  const { data, isLoading } = useGet({ key: QUERY_KEY, url: API_URL, params });

  const items = data?.data?.items ?? [];
  const total = data?.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / pagination.pageSize));

  const columns = [
    {
      accessorKey: "name",
      header: "Name",
      cell: ({ row }) => (
        <span className="font-semibold">{row.original.name}</span>
      ),
    },
    {
      accessorKey: "nameAr",
      header: "Arabic Name",
      cell: ({ row }) => (
        <span dir="rtl">{row.original.nameAr || "-"}</span>
      ),
    },
    // status column — GenericDataTable renders the toggle automatically
    { accessorKey: "status", header: "Status" },
  ];

  return (
    <GenericDataTable
      title="Expense Categories"
      columns={columns}
      data={items}
      isLoading={isLoading}
      queryKey={QUERY_KEY}
      editApiUrl={API_URL}
      deleteApiUrl={API_URL}
      onAdd={() =>
        navigate("/expense-categories/add", {
          state: { fromPage: pagination.pageIndex },
        })
      }
      onEdit={(row) =>
        navigate(`/expense-categories/edit/${row.id}`, {
          state: { fromPage: pagination.pageIndex },
        })
      }
      pagination={pagination}
      setPagination={setPagination}
      pageCount={pageCount}
      onSearchChange={setSearch}
    />
  );
}
