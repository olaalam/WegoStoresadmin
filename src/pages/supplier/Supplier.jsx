import { useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import GenericDataTable from "@/components/GenericDataTable";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";
import { cn } from "@/lib/utils";

const API_URL = "/sub_admin/suppliers";
const QUERY_KEY = "suppliers";

const formatMoney = (value) =>
  Number(value ?? 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export default function Supplier() {
  const { t, language } = useI18n();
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
  const { data: listsData } = useGet({
    key: ["suppliers-lists", language],
    url: `${API_URL}/lists`,
    params: { lang: language },
  });

  const items = data?.data?.items ?? [];
  const total = data?.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / pagination.pageSize));
  const citiesById = Object.fromEntries(
    (listsData?.data?.cities ?? []).map((city) => [String(city.id), city.name])
  );

  const columns = useMemo(() => {
    const text = (key, header) => ({
      accessorKey: key,
      header,
      cell: ({ row }) => row.original[key] || "-",
    });
    const money = (key, header) => ({
      accessorKey: key,
      header,
      cell: ({ row }) => (
        <span className="tabular-nums">{formatMoney(row.original[key])}</span>
      ),
    });

    return [
      text("name", "Name"),
      text("companyName", "Company"),
      {
        accessorKey: "phone",
        header: "Phone",
        cell: ({ row }) => <span dir="ltr">{row.original.phone || "-"}</span>,
      },
      {
        accessorKey: "city_id",
        header: "City",
        cell: ({ row }) =>
          citiesById[String(row.original.city_id)] || "-",
      },
      money("debit", "Debit"),
      money("credit", "Credit"),
      {
        accessorKey: "balance",
        header: "Balance",
        cell: ({ row }) => {
          const balance = Number(row.original.balance ?? 0);
          return (
            <span
              title={balance > 0 ? t("The store owes this supplier") : undefined}
              className={cn(
                "font-bold tabular-nums",
                balance > 0 && "text-red-600"
              )}
            >
              {formatMoney(balance)}
            </span>
          );
        },
      },
    ];
  }, [t, citiesById]);

  return (
    <GenericDataTable
      title="Suppliers"
      columns={columns}
      data={items}
      isLoading={isLoading}
      queryKey={QUERY_KEY}
      deleteApiUrl={API_URL}
      onAdd={() =>
        navigate("/suppliers/add", { state: { fromPage: pagination.pageIndex } })
      }
      onEdit={(row) =>
        navigate(`/suppliers/edit/${row.id}`, {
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