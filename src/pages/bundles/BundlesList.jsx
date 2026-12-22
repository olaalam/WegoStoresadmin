import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import GenericDataTable from "@/components/GenericDataTable";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";

export default function BundlesList() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
  const [search, setSearch] = useState("");
  const { data, isLoading, isError, refetch } = useGet({
    key: ["bundles", pagination.pageIndex, pagination.pageSize, search],
    url: "/sub_admin/bundles",
    params: {
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
      ...(search.trim() ? { search: search.trim() } : {}),
    },
  });

  const bundles = data?.data?.bundles || [];
  const totalPages = data?.data?.pagination?.totalPages || 1;
  const columns = [
    {
      accessorKey: "image",
      header: "Image",
      cell: ({ row }) =>
        row.original.image ? (
          <img
            src={row.original.image}
            alt={row.original.name}
            className="h-10 w-10 rounded-md border object-cover"
          />
        ) : (
          "—"
        ),
    },
    { accessorKey: "name", header: "Bundle" },
    { accessorKey: "price", header: "Price" },
    { accessorKey: "status", header: "Active" },
  ];

  if (isError) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-4 py-10 text-center">
          <p className="text-sm text-destructive">{t("Could not load bundles.")}</p>
          <Button type="button" variant="outline" onClick={() => refetch()}>
            {t("Try again")}
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <GenericDataTable
      title="Bundles"
      columns={columns}
      data={bundles}
      isLoading={isLoading}
      queryKey="bundles"
      deleteApiUrl="/sub_admin/bundles"
      bulkDeleteApiUrl="/sub_admin/bundles/bulk"
      pagination={pagination}
      setPagination={setPagination}
      pageCount={totalPages}
      onSearchChange={setSearch}
      onAdd={() => navigate("/bundles/add")}
      onEdit={(bundle) =>
        navigate(`/bundles/edit/${bundle.id}`, { state: { item: bundle } })
      }
    />
  );
}
