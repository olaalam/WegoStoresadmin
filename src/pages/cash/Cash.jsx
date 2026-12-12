import { useNavigate } from "react-router-dom";
import GenericDataTable from "@/components/GenericDataTable";
import EditableImageCell from "@/components/EditableImageCell";
import { useGet } from "@/hooks/useGet";

export default function Cash() {
  const navigate = useNavigate();

  const { data, isLoading } = useGet({
    key: ["cash-settings"],
    url: "/sub_admin/cash",
  });

  const cash = data?.data?.cash ?? null;
  const cashList = cash ? [cash] : [];

  const columns = [
    {
      accessorKey: "logo",
      header: "Logo",
      cell: ({ row }) => (
        <EditableImageCell
          src={row.original.logo}
          alt={row.original.name || "Cash logo"}
          editUrl="/sub_admin/cash"
          fieldName="logo"
          queryKey="cash-settings"
          className="object-contain bg-white p-0.5"
        />
      ),
    },
    {
      accessorKey: "name",
      header: "Method Name",
      cell: ({ row }) => (
        <div>
          <div className="font-semibold">{row.original.name || "—"}</div>
          {row.original.names?.en &&
            row.original.names.en !== row.original.name && (
              <div className="text-xs text-muted-foreground">
                {row.original.names.en}
              </div>
            )}
        </div>
      ),
    },
    { accessorKey: "status", header: "Status" },
  ];

  return (
    <GenericDataTable
      title="Cash Settings"
      columns={columns}
      data={cashList}
      isLoading={isLoading}
      queryKey="cash-settings"
      editApiUrl="/sub_admin/cash"
      statusWithoutId
      hideSearch
      onAdd={cash ? undefined : () => navigate("/cash-settings/add")}
      onEdit={(item) =>
        navigate(`/cash-settings/edit/${item.id}`, { state: { item } })
      }
    />
  );
}
