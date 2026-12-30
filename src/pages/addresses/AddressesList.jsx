import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ExternalLink } from "lucide-react";
import GenericDataTable from "@/components/GenericDataTable";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";

export default function AddressesList() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
  const [search, setSearch] = useState("");

  const { data: listsRes } = useGet({
    key: ["addresses-lists"],
    url: "/sub_admin/addresses/lists",
  });

  const customers = listsRes?.data?.customers || [];
  const selectedCustomerId =
    searchParams.get("customer_id") || customers[0]?.id || "";

  useEffect(() => {
    if (!searchParams.get("customer_id") && customers[0]?.id) {
      setSearchParams({ customer_id: customers[0].id }, { replace: true });
    }
  }, [customers, searchParams, setSearchParams]);

  const { data, isLoading } = useGet({
    key: [
      "addresses",
      selectedCustomerId,
      pagination.pageIndex,
      pagination.pageSize,
      search,
    ],
    url: "/sub_admin/addresses",
    params: {
      customer_id: selectedCustomerId,
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
      ...(search.trim() ? { search: search.trim() } : {}),
    },
    enabled: Boolean(selectedCustomerId),
  });

  const addresses = data?.data?.addresses || [];
  const totalPages = data?.data?.pagination?.totalPages || 1;

  const columns = [
    { accessorKey: "customer_name", header: "Customer" },
    { accessorKey: "address", header: "Address" },
    { accessorKey: "street", header: "Street" },
    { accessorKey: "building_num", header: "Building" },
    { accessorKey: "floor", header: "Floor" },
    {
      accessorKey: "map_url",
      header: "Map",
      cell: ({ row }) =>
        row.original.map_url ? (
          <a
            href={row.original.map_url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            {t("Open Map")}{" "}<ExternalLink className="h-3 w-3" />
          </a>
        ) : (
          <span className="text-muted-foreground text-xs">—</span>
        ),
    },
  ];

  const filterSlot = (
    <Select
      value={selectedCustomerId}
      onValueChange={(val) => {
        setSearchParams({ customer_id: val });
        setPagination((p) => ({ ...p, pageIndex: 0 }));
      }}
    >
      <SelectTrigger className="w-[220px]">
        <SelectValue placeholder={t("Select Customer")} />
      </SelectTrigger>
      <SelectContent>
        {customers.map((c) => (
          <SelectItem key={c.id} value={c.id}>
            {c.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  return (
    <GenericDataTable
      title="Customer Addresses"
      columns={columns}
      data={addresses}
      isLoading={isLoading}
      queryKey={["addresses", selectedCustomerId]}
      deleteApiUrl="/sub_admin/addresses"
      bulkDeleteApiUrl="/sub_admin/addresses/bulk"
      supportsDeleteChildren
      pagination={pagination}
      setPagination={setPagination}
      pageCount={totalPages}
      onSearchChange={setSearch}
      filterSlot={filterSlot}
      onAdd={() =>
        navigate(
          selectedCustomerId
            ? `/addresses/add?customer_id=${selectedCustomerId}`
            : "/addresses/add"
        )
      }
      onEdit={(item) =>
        navigate(`/addresses/edit/${item.id}`, { state: { item } })
      }
    />
  );
}
