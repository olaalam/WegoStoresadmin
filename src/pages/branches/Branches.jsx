import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye } from "lucide-react";
import GenericDataTable from "@/components/GenericDataTable";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";

const BRANCHES_URL = "/sub_admin/branches"; // change if your endpoint is different

// Reads { data: { items: [..] } } and also plain or nested arrays
const toList = (res) => {
  let node = res;
  while (node && !Array.isArray(node)) node = node.items ?? node.branches ?? node.data;
  return node ?? [];
};

const quantity = (key, header) => ({
  accessorKey: key,
  header,
  cell: ({ row }) => row.original[key] ?? "-",
});

const baseColumns = [
  { accessorKey: "name", header: "Name" },
  { accessorKey: "nameAr", header: "Arabic Name", cell: ({ row }) => row.original.nameAr || "-" },
  quantity("stock", "Stock"),
  quantity("showedStock", "Showed Stock"),
  quantity("hideStock", "Hidden Stock"),
  {
    id: "location",
    header: "Location",
    cell: ({ row }) => {
      const { lat, lng } = row.original;
      if (lat == null || lng == null) return "-";
      return (
        <a
          href={`https://www.google.com/maps?q=${lat},${lng}`}
          target="_blank"
          rel="noreferrer"
          className="text-primary underline"
          dir="ltr"
        >
          {lat}, {lng}
        </a>
      );
    },
  },
  // No cell here: GenericDataTable renders the status switch itself
  { accessorKey: "status", header: "Status" },
];

export default function Branches() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const [selectedBranch, setSelectedBranch] = useState(null);
  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize: Number(localStorage.getItem("tablePageSize")) || 10,
  });
  const [search, setSearch] = useState("");

  const { data, isLoading } = useGet({
    key: "branches",
    url: BRANCHES_URL,
    params: {
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
      ...(search.trim() ? { search: search.trim() } : {}),
    },
  });
  const total = data?.data?.total ?? 0;
  const accounts = selectedBranch?.financialAccounts ?? [];

  const columns = useMemo(() => {
    const accountsColumn = {
      id: "financialAccounts",
      header: "Financial Accounts",
      cell: ({ row }) => (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="gap-1.5"
          onClick={() => setSelectedBranch(row.original)}
        >
          <Eye className="h-4 w-4" />
          {t("View")}
        </Button>
      ),
    };
    // Keep Status as the last data column
    return [...baseColumns.slice(0, -1), accountsColumn, baseColumns.at(-1)];
  }, [t]);

  return (
    <>
    <GenericDataTable
      title="Branches"
      columns={columns}
      data={toList(data)}
      isLoading={isLoading}
      pagination={pagination}
      setPagination={setPagination}
      pageCount={Math.max(1, Math.ceil(total / pagination.pageSize))}
      onSearchChange={setSearch}
      queryKey="branches"
      editApiUrl={BRANCHES_URL}
      deleteApiUrl={BRANCHES_URL}
      onAdd={() => navigate("/branch/add")}
      onEdit={(branch) => navigate(`/branch/edit/${branch.id || branch._id}`)}
    />

    <Dialog
      open={Boolean(selectedBranch)}
      onOpenChange={(open) => !open && setSelectedBranch(null)}
    >
      <DialogContent className="max-h-[80vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {t("Financial Accounts")} - {selectedBranch?.name}
          </DialogTitle>
        </DialogHeader>

        {accounts.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">
            {t("No data found")}
          </p>
        ) : (
          <div className="space-y-2">
            {accounts.map((account) => (
              <div
                key={account.id}
                className="flex items-center justify-between gap-3 rounded-lg border p-3 text-sm flex-wrap"
              >
                <div>
                  <p className="font-semibold">{account.name}</p>
                  {account.nameAr && (
                    <p className="text-muted-foreground" dir="rtl">
                      {account.nameAr}
                    </p>
                  )}
                </div>
                <div className="flex gap-2 text-xs">
                  {account.isDefault && (
                    <span className="rounded-full border px-2 py-0.5">{t("Default")}</span>
                  )}
                  <span className="rounded-full bg-muted px-2 py-0.5">
                    {t(account.status === "active" ? "Active" : "Inactive")}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
    </>
  );
}