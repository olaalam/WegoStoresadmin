import { useState, useMemo } from "react";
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
import AddPage from "@/components/AddPage";
import { useGet } from "@/hooks/useGet";
import { toast } from "sonner";
import { Eye, X } from "lucide-react";

const ALL = "__all__";

function parseJsonArray(value) {
  if (Array.isArray(value)) return value;
  if (typeof value !== "string" || !value.trim()) return [];
  const parsed = JSON.parse(value);
  if (!Array.isArray(parsed)) {
    throw new Error("Section data must be a JSON array");
  }
  return parsed;
}

export default function SectionsPage() {
  const [nameInput, setNameInput] = useState("");
  const [appliedName, setAppliedName] = useState("");
  const [statusFilter, setStatusFilter] = useState(ALL);

  // modal state for Add / Edit via AddPage
  const [formOpen, setFormOpen] = useState(false);
  const [editingSection, setEditingSection] = useState(null);

  // optional quick JSON preview modal
  const [previewSection, setPreviewSection] = useState(null);

  const params = {
    ...(appliedName ? { name: appliedName } : {}),
    ...(statusFilter !== ALL ? { status: statusFilter } : {}),
  };

  const { data, isLoading, refetch } = useGet({
    key: ["sections"],
    url: "/sub_admin/sections",
    params,
  });

  const sections = useMemo(() => {
    const list = data?.data?.sections || data?.data || [];
    return Array.isArray(list) ? list : [];
  }, [data]);

  const handleOpenAdd = () => {
    setEditingSection(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (section) => {
    setEditingSection({
      ...section,
      dataText: JSON.stringify(
        Array.isArray(section.data) ? section.data : [],
        null,
        2
      ),
      status: Boolean(section.status),
    });
    setFormOpen(true);
  };

  const handleCloseForm = () => {
    setFormOpen(false);
    setEditingSection(null);
  };

  const transformPayload = (values) => {
    try {
      const parsedData = parseJsonArray(values.dataText ?? values.data);
      const cleanName = String(values.name || "").trim();
      if (!cleanName) {
        toast.error("Section name is required");
        throw new Error("Section name is required");
      }
      return {
        name: cleanName,
        data: parsedData,
        status: Boolean(values.status),
      };
    } catch (err) {
      toast.error(err?.message || "Enter valid JSON for section data");
      throw err;
    }
  };

  const fields = useMemo(
    () => [
      {
        name: "name",
        label: "Section Name",
        type: "text",
        required: true,
        placeholder: "e.g. hero_banners",
        fullWidth: true,
      },
      {
        name: "dataText",
        label: "Section Data (JSON Array)",
        type: "textarea",
        required: true,
        placeholder: '[{"title":"Welcome"}]',
        fullWidth: true,
      },
      {
        name: "status",
        label: "Active Status",
        type: "switch",
      },
    ],
    []
  );

  const columns = useMemo(
    () => [
      {
        accessorKey: "name",
        header: "Section Name",
        cell: ({ row }) => (
          <span className="font-semibold text-foreground">
            {row.original.name}
          </span>
        ),
      },
      {
        id: "itemsCount",
        header: "Items Count",
        cell: ({ row }) => {
          const items = Array.isArray(row.original.data)
            ? row.original.data
            : [];
          return (
            <span className="rounded-md bg-muted px-2.5 py-1 font-mono text-xs font-medium">
              {items.length} item(s)
            </span>
          );
        },
      },
      {
        accessorKey: "updatedAt",
        header: "Last Updated",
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

  const handleApplyFilters = (e) => {
    e.preventDefault();
    setAppliedName(nameInput.trim());
  };

  const filterSlot = (
    <form
      onSubmit={handleApplyFilters}
      className="flex w-full flex-wrap items-center gap-3"
    >
      <Input
        value={nameInput}
        onChange={(e) => setNameInput(e.target.value)}
        placeholder="Filter by exact section name..."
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
          className="h-9 gap-1 rounded-xl text-muted-foreground"
          onClick={() => {
            setNameInput("");
            setAppliedName("");
            setStatusFilter(ALL);
          }}
        >
          <X className="h-3.5 w-3.5" />
          Reset
        </Button>
      )}

      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="ml-auto h-9 rounded-xl"
        onClick={() => refetch()}
      >
        Refresh
      </Button>
    </form>
  );

  return (
    <div className="space-y-6">
      <GenericDataTable
        title="Store Sections"
        columns={columns}
        data={sections}
        isLoading={isLoading}
        queryKey={["sections"]}
        onAdd={handleOpenAdd}
        onEdit={handleOpenEdit}
        editApiUrl="/sub_admin/sections"
        statusWithoutId
        filterSlot={filterSlot}
        customActions={(row) => (
          <Button
            variant="ghost"
            size="icon"
            title="View JSON"
            onClick={() => setPreviewSection(row)}
            className="h-8 w-8 rounded-lg text-muted-foreground hover:bg-amber-50 hover:text-amber-600 dark:hover:bg-amber-950/30"
          >
            <Eye className="h-4 w-4" />
          </Button>
        )}
      />

      {/* Add / Edit Modal using AddPage */}
      <Dialog open={formOpen} onOpenChange={(open) => !open && handleCloseForm()}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto border-0 bg-transparent p-0 shadow-none">
          <DialogHeader className="sr-only">
            <DialogTitle>
              {editingSection ? "Edit Section" : "Add Section"}
            </DialogTitle>
          </DialogHeader>
          <AddPage
            title="Section"
            apiUrl="/sub_admin/sections"
            queryKey={["sections"]}
            method={editingSection ? "put" : "post"}
            bypassIdInEdit
            fields={fields}
            initialData={
              editingSection || {
                name: "",
                dataText: "[]",
                status: true,
              }
            }
            transformPayload={transformPayload}
            onSuccessAction={handleCloseForm}
          />
        </DialogContent>
      </Dialog>

      {/* JSON Preview Modal */}
      <Dialog
        open={!!previewSection}
        onOpenChange={(open) => !open && setPreviewSection(null)}
      >
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{previewSection?.name} — JSON Data</DialogTitle>
          </DialogHeader>
          <pre className="max-h-96 overflow-auto rounded-lg border bg-muted/50 p-3 font-mono text-xs">
            {JSON.stringify(previewSection?.data || [], null, 2)}
          </pre>
        </DialogContent>
      </Dialog>
    </div>
  );
}