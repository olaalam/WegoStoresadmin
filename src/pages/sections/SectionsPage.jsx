import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import GenericDataTable from "@/components/GenericDataTable";
import { useGet } from "@/hooks/useGet";
import { Eye, X, RotateCcw } from "lucide-react";

const ALL = "__all__";

export default function Sections() {
  const navigate = useNavigate();

  const [nameInput, setNameInput] = useState("");
  const [appliedName, setAppliedName] = useState("");
  const [statusFilter, setStatusFilter] = useState(ALL);
  const [previewSection, setPreviewSection] = useState(null);

  const params = {
    ...(appliedName ? { name: appliedName } : {}),
    ...(statusFilter !== ALL ? { status: statusFilter } : {}),
  };

  const { data, isLoading, refetch } = useGet({
    key: ["sections", appliedName, statusFilter],
    url: "/sub_admin/sections",
    params,
  });

  const sections = useMemo(() => {
    const list = data?.data?.sections || data?.data || [];
    return Array.isArray(list) ? list : [];
  }, [data]);

  const handleAdd = () => {
    navigate("/sections/add");
  };

  const handleEdit = (section) => {
    const identifier = section?.id || section?.name;
    navigate(`/sections/edit/${encodeURIComponent(identifier)}`, {
      state: { section },
    });
  };

  const handleApplyFilters = (e) => {
    e.preventDefault();
    setAppliedName(nameInput.trim());
  };

  const handleResetFilters = () => {
    setNameInput("");
    setAppliedName("");
    setStatusFilter(ALL);
  };

  const columns = useMemo(
    () => [
      {
        accessorKey: "name",
        header: "Section Name",
        cell: ({ row }) => (
          <span className="font-mono text-xs font-semibold text-foreground sm:text-sm">
            {row.original.name}
          </span>
        ),
      },
      {
        id: "itemsCount",
        header: "Items",
        cell: ({ row }) => {
          const items = Array.isArray(row.original.data)
            ? row.original.data
            : [];
          return (
            <span className="rounded-md bg-muted px-2.5 py-1 font-mono text-xs font-medium text-foreground">
              {items.length} {items.length === 1 ? "item" : "items"}
            </span>
          );
        },
      },
      {
        accessorKey: "updatedAt",
        header: "Updated At",
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">
            {row.original.updatedAt
              ? new Date(row.original.updatedAt).toLocaleString()
              : "—"}
          </span>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
      },
    ],
    []
  );

  const filterSlot = (
    <form
      onSubmit={handleApplyFilters}
      className="flex w-full flex-wrap items-center gap-3"
    >
      <Input
        value={nameInput}
        onChange={(e) => setNameInput(e.target.value)}
        placeholder="Exact section name (e.g. hero_banner)..."
        className="h-9 w-full rounded-xl sm:w-64"
      />

      <Select
        value={statusFilter}
        onValueChange={(val) => setStatusFilter(val)}
      >
        <SelectTrigger className="h-9 w-full rounded-xl sm:w-44">
          <SelectValue placeholder="All statuses" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>All statuses</SelectItem>
          <SelectItem value="true">Active</SelectItem>
          <SelectItem value="false">Inactive</SelectItem>
        </SelectContent>
      </Select>

      <Button type="submit" variant="outline" size="sm" className="h-9 rounded-xl">
        Apply
      </Button>

      {(appliedName || statusFilter !== ALL) && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleResetFilters}
          className="h-9 gap-1 rounded-xl text-muted-foreground"
        >
          <X className="h-3.5 w-3.5" />
          Reset
        </Button>
      )}

      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => refetch()}
        className="ml-auto h-9 gap-1.5 rounded-xl"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        Refresh
      </Button>
    </form>
  );

  return (
    <div className="space-y-6">
      <GenericDataTable
        title="Sections"
        columns={columns}
        data={sections}
        isLoading={isLoading}
        queryKey={["sections"]}
        onAdd={handleAdd}
        onEdit={handleEdit}
        editApiUrl="/sub_admin/sections"
        statusWithoutId
        filterSlot={filterSlot}
        customActions={(row) => (
          <Button
            variant="ghost"
            size="icon"
            title="Preview JSON Data"
            onClick={() => setPreviewSection(row)}
            className="h-8 w-8 rounded-lg text-muted-foreground hover:bg-amber-50 hover:text-amber-600 dark:hover:bg-amber-950/30"
          >
            <Eye className="h-4 w-4" />
          </Button>
        )}
      />

      <Dialog
        open={!!previewSection}
        onOpenChange={(open) => !open && setPreviewSection(null)}
      >
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle className="font-mono text-base">
              {previewSection?.name} — data
            </DialogTitle>
          </DialogHeader>
          <pre className="max-h-96 overflow-auto rounded-lg border bg-muted/50 p-3.5 font-mono text-xs leading-relaxed">
            {JSON.stringify(previewSection?.data ?? [], null, 2)}
          </pre>
        </DialogContent>
      </Dialog>
    </div>
  );
}

