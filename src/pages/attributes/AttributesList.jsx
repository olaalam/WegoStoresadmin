import { useState } from "react";
import { useNavigate } from "react-router-dom";
import GenericDataTable from "@/components/GenericDataTable";
import { Badge } from "@/components/ui/badge";
import { useGet } from "@/hooks/useGet";
import { Button } from "@/components/ui/button";
import { Palette } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";

export default function AttributesList() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
  const [search, setSearch] = useState("");

  const { data, isLoading } = useGet({
    key: ["attributes", pagination.pageIndex, pagination.pageSize, search],
    url: "/sub_admin/attributes",
    params: {
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
      ...(search.trim() ? { search: search.trim() } : {}),
    },
  });

  const attributes = data?.data?.attributes || [];
  const totalPages = data?.data?.pagination?.totalPages || 1;

  const columns = [
    {
      accessorKey: "name",
      header: "Attribute Name",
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
    {
      accessorKey: "values",
      header: "Values",
      cell: ({ row }) => {
        const vals = row.original.values || [];
        if (!vals.length) return <span className="text-muted-foreground">{t("None")}</span>;
        return (
          <div className="flex flex-wrap gap-1">
            {vals.slice(0, 5).map((v) => (
              <Badge key={v.id} variant="secondary" className="text-xs">
                {v.name}
              </Badge>
            ))}
            {vals.length > 5 && (
              <Badge variant="outline" className="text-xs">
                +{vals.length - 5}
              </Badge>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <GenericDataTable
      title="Attributes & Values"
      columns={columns}
      data={attributes}
      isLoading={isLoading}
      queryKey="attributes"
      deleteApiUrl="/sub_admin/attributes"
      bulkDeleteApiUrl="/sub_admin/attributes/bulk"
      pagination={pagination}
      setPagination={setPagination}
      pageCount={totalPages}
      onSearchChange={setSearch}
      onAdd={() => navigate("/attributes/add")}
      onEdit={(item) =>
        navigate(`/attributes/edit/${item.id}`, { state: { item } })
      }
      customActions={(item) =>
        item.name === "Color" || item.names?.en === "Color" ? (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/attributes/color")}
            aria-label="Manage color values"
          >
            <Palette className="h-4 w-4" />
          </Button>
        ) : null
      }
    />
  );
}
