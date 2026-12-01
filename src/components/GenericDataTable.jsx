import { useState, useMemo, useEffect, useCallback } from "react";
import { useLocation } from "react-router-dom";
import {
  useReactTable,
  getCoreRowModel,
  getPaginationRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  flexRender,
} from "@tanstack/react-table";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Pencil,
  Trash2,
  Plus,
  Search,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import DeleteDialog from "./DeleteDialog";
import LoadingSpinner from "./LoadingSpinner";
import { useMutation } from "@/hooks/useMutation";
import api, { extractApiError } from "@/lib/axios";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useI18n } from "@/i18n/I18nProvider";

const getPaginationRange = (currentPage, totalPages) => {
  const current = currentPage + 1;

  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  if (current <= 3) {
    return [1, 2, 3, 4, "...", totalPages];
  }
  if (current >= totalPages - 2) {
    return [1, "...", totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
  }
  return [1, "...", current - 1, current, current + 1, "...", totalPages];
};

const getSavedPageSize = () => {
  const savedSize = localStorage.getItem("tablePageSize");
  return savedSize ? Number(savedSize) : 10;
};

export default function GenericDataTable({
  columns,
  data = [],
  title,
  onAdd,
  onEdit,
  editApiUrl,
  deleteApiUrl,
  bulkDeleteApiUrl,
  queryKey,
  isLoading,
  actions = true,
  customActions,
  filterSlot,
  highlightedId,
  pagination: controlledPagination,
  setPagination: setControlledPagination,
  deleteWithoutId = false,
  pageCount: controlledPageCount,
  statusWithoutId = false,
  hideSearch = false,
  isRTL = false,
}) {
  const { t, isRTL: contextIsRTL } = useI18n();
  const rtl = isRTL || contextIsRTL;
  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState([]);
  const [deleteId, setDeleteId] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);

  const location = useLocation();
  const queryClient = useQueryClient();
  const activeHighlightedId = highlightedId ?? location.state?.highlightedId;

  const [internalPagination, setInternalPagination] = useState({
    pageIndex: location.state?.pageIndex ?? location.state?.fromPage ?? 0,
    pageSize: getSavedPageSize(),
  });
  const pagination = controlledPagination ?? internalPagination;
  const setPagination = setControlledPagination ?? setInternalPagination;

  useEffect(() => {
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  }, [globalFilter, setPagination]);

  const sortedData = useMemo(() => {
    if (!Array.isArray(data)) return [];
    return data;
  }, [data]);

  const updateStatusMutation = useMutation({
    url: ({ id }) =>
      !statusWithoutId && id ? `${editApiUrl}/${id}` : editApiUrl,
    method: "put",
    invalidateKeys: queryKey
      ? Array.isArray(queryKey)
        ? queryKey
        : [queryKey]
      : [],
    successMessage: "Status updated successfully",
    errorMessage: "Failed to update status",
  });

  const handleBulkDelete = async () => {
    if (!bulkDeleteApiUrl || selectedIds.length === 0) return;
    setIsBulkDeleting(true);
    try {
      const { data: res } = await api.delete(bulkDeleteApiUrl, {
        data: { ids: selectedIds },
      });
      toast.success(
        res?.data?.message || `${selectedIds.length} item(s) deleted`
      );
      setSelectedIds([]);
      if (queryKey) {
        queryClient.invalidateQueries({
          queryKey: Array.isArray(queryKey) ? queryKey : [queryKey],
        });
      }
    } catch (error) {
      toast.error(extractApiError(error, "Bulk delete failed"));
    } finally {
      setIsBulkDeleting(false);
    }
  };

  const toggleSelectAll = useCallback((checked) => {
    if (checked) {
      setSelectedIds(sortedData.map((r) => r.id || r._id).filter(Boolean));
    } else {
      setSelectedIds([]);
    }
  }, [sortedData]);

  const toggleSelectRow = useCallback((id, checked) => {
    setSelectedIds((prev) =>
      checked ? [...prev, id] : prev.filter((item) => item !== id)
    );
  }, []);

  const tableColumns = useMemo(() => {
    const baseColumns = [];

    if (bulkDeleteApiUrl) {
      baseColumns.push({
        id: "select",
        header: () => (
          <input
            type="checkbox"
            checked={
              sortedData.length > 0 && selectedIds.length === sortedData.length
            }
            onChange={(e) => toggleSelectAll(e.target.checked)}
            className="h-4 w-4 rounded border-gray-300 accent-slate-900 cursor-pointer"
          />
        ),
        cell: ({ row }) => {
          const rowId = row.original.id || row.original._id;
          return (
            <input
              type="checkbox"
              checked={selectedIds.includes(rowId)}
              onChange={(e) => toggleSelectRow(rowId, e.target.checked)}
              className="h-4 w-4 rounded border-gray-300 accent-slate-900 cursor-pointer"
            />
          );
        },
        size: 40,
      });
    }

    baseColumns.push({
      id: "rowNumber",
      header: "#",
      cell: ({ row, table }) => {
        const pageIndex = table.getState().pagination.pageIndex;
        const pageSize = table.getState().pagination.pageSize;
        const indexInCurrentPage = table
          .getRowModel()
          .rows.findIndex((r) => r.id === row.id);

        return (
          <span className="font-mono text-xs font-semibold text-muted-foreground">
            {pageIndex * pageSize + indexInCurrentPage + 1}
          </span>
        );
      },
      size: 60,
    });

    columns.forEach((col) => {
      const localizedColumn =
        typeof col.header === "string" ? { ...col, header: t(col.header) } : col;
      if (col.cell) {
        baseColumns.push(localizedColumn);
        return;
      }

      const isStatusField =
        col.accessorKey === "status" || col.accessorKey === "isActive";

      if (isStatusField && editApiUrl) {
        baseColumns.push({
          ...localizedColumn,
          cell: ({ row }) => {
            const currentStatus = row.getValue(col.accessorKey);
            const isActive =
              currentStatus === "active" ||
              currentStatus === true ||
              currentStatus === 1;
            const rowId = row.original.id || row.original._id;

            return (
              <div className="flex items-center justify-center gap-2">
                <Switch
                  checked={isActive}
                  disabled={updateStatusMutation.isPending}
                  onCheckedChange={(checked) => {
                    const newStatus =
                      typeof currentStatus === "boolean" ||
                      col.accessorKey === "isActive"
                        ? checked
                        : checked
                          ? "active"
                          : "inactive";

                    updateStatusMutation.mutate({
                      id: rowId,
                      data: { [col.accessorKey]: newStatus },
                    });
                  }}
                />
                <span
                  className={cn(
                    "text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded-full",
                    isActive
                      ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400"
                      : "bg-muted text-muted-foreground"
                  )}
                >
                  {t(isActive ? "Active" : "Inactive")}
                </span>
              </div>
            );
          },
        });
      } else {
        baseColumns.push(localizedColumn);
      }
    });

    if (actions || customActions) {
      baseColumns.push({
        id: "actions",
        header: t("Actions"),
        cell: ({ row }) => {
          const rowId = row.original.id || row.original._id;
          return (
            <div className="flex items-center justify-center gap-1">
              {customActions?.(row.original)}
              {actions && onEdit && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onEdit(row.original)}
                  className="h-8 w-8 text-muted-foreground hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/30 rounded-lg transition-all duration-200 hover:scale-110"
                >
                  <Pencil className="h-4 w-4" />
                </Button>
              )}
              {actions && deleteApiUrl && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() =>
                    setDeleteId(deleteWithoutId ? "single" : rowId)
                  }
                  className="h-8 w-8 text-muted-foreground hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-all duration-200 hover:scale-110"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          );
        },
      });
    }

    return baseColumns;
  }, [
    columns,
    onEdit,
    deleteApiUrl,
    bulkDeleteApiUrl,
    actions,
    customActions,
    editApiUrl,
    updateStatusMutation,
    deleteWithoutId,
    selectedIds,
    sortedData,
    t,
    toggleSelectAll,
    toggleSelectRow,
  ]);

  const table = useReactTable({
    data: sortedData,
    columns: tableColumns,
    state: {
      globalFilter,
      pagination,
      sorting,
    },
    onGlobalFilterChange: setGlobalFilter,
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    autoResetPageIndex: false,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: controlledPageCount
      ? undefined
      : getPaginationRowModel(),
    manualPagination: !!controlledPageCount,
    pageCount: controlledPageCount ?? undefined,
    initialState: {
      pagination: {
        pageSize: getSavedPageSize(),
      },
    },
  });

  const currentPage = table.getState().pagination.pageIndex;
  const totalPages = controlledPageCount ?? table.getPageCount();
  const paginationRange = useMemo(
    () => getPaginationRange(currentPage, totalPages),
    [currentPage, totalPages]
  );

  return (
    <div className="relative w-full min-w-0 space-y-4 sm:space-y-6">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-3 border-b border-border/60">
        <div className="flex items-center gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-900 via-zinc-800 to-slate-700 text-white shadow-md sm:h-12 sm:w-12">
            <span className="text-xl font-black uppercase">{title?.[0]}</span>
          </div>

          <div className="space-y-0.5">
            <h2 className="truncate text-lg font-bold tracking-tight sm:text-xl">
              {t(title)}
            </h2>
            <p className="text-xs text-muted-foreground font-medium">
              {t("Manage and monitor")}{" "}
              <span className="font-semibold text-foreground">{t(title)}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-end sm:self-center w-full sm:w-auto">
          {bulkDeleteApiUrl && selectedIds.length > 0 && (
            <Button
              variant="destructive"
              size="sm"
              onClick={handleBulkDelete}
              disabled={isBulkDeleting}
              className="h-10 rounded-xl gap-1.5 shadow-sm transition-all hover:-translate-y-0.5"
            >
              <Trash2 className="h-4 w-4" />
              <span>
                {isBulkDeleting
                  ? t("Deleting...")
                  : t("Delete Selected ({count})", {
                      count: selectedIds.length,
                    })}
              </span>
            </Button>
          )}

          <Select
            value={String(pagination.pageSize)}
            onValueChange={(value) => {
              const newSize = Number(value);
              localStorage.setItem("tablePageSize", newSize);
              setPagination((prev) => ({
                ...prev,
                pageSize: newSize,
                pageIndex: 0,
              }));
            }}
          >
            <SelectTrigger className="w-[75px] h-10 text-xs rounded-xl bg-background shadow-sm">
              <SelectValue placeholder={pagination.pageSize} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="10">10</SelectItem>
              <SelectItem value="20">20</SelectItem>
              <SelectItem value="50">50</SelectItem>
              <SelectItem value="100">100</SelectItem>
            </SelectContent>
          </Select>

          {!hideSearch && (
            <div className="relative w-full sm:w-64">
              <Search
                className={cn(
                  "absolute top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground",
                  rtl ? "right-3" : "left-3"
                )}
              />
              <Input
                placeholder={t("Search...")}
                value={globalFilter ?? ""}
                onChange={(e) => setGlobalFilter(e.target.value)}
                className={cn(
                  "h-10 rounded-xl bg-background shadow-sm text-sm transition-all focus-visible:ring-slate-900",
                  rtl ? "pr-9 pl-4" : "pl-9 pr-4"
                )}
              />
            </div>
          )}

          {onAdd && (
            <Button
              onClick={onAdd}
              className="h-10 rounded-xl font-semibold bg-gradient-to-r from-slate-950 via-zinc-900 to-slate-800 text-white shadow-md hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 gap-2 shrink-0 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>{t("Add New")}</span>
            </Button>
          )}
        </div>
      </div>

      {filterSlot && (
        <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-border/70 bg-card/90 p-4 shadow-sm">
          {filterSlot}
        </div>
      )}

      {/* TABLE BOX */}
      <div className="rounded-2xl border border-border/70 bg-card shadow-md shadow-slate-200/40 dark:shadow-none overflow-hidden">
        <div className="overflow-x-auto">
          <Table className="min-w-[680px]">
            <TableHeader className="bg-gradient-to-r from-slate-100/90 to-slate-50/90 dark:from-slate-900/90 dark:to-zinc-900/90 border-b">
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow
                  key={headerGroup.id}
                  className="hover:bg-transparent border-none"
                >
                  {headerGroup.headers.map((header) => (
                    <TableHead
                      key={header.id}
                      className="h-13 align-middle text-xs font-bold uppercase tracking-wider text-muted-foreground py-3.5 px-4 text-center"
                    >
                      {flexRender(
                        header.column.columnDef.header,
                        header.getContext()
                      )}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>

            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell
                    colSpan={tableColumns.length}
                    className="text-center h-48"
                  >
                    <div className="flex flex-col items-center justify-center gap-2">
                      <LoadingSpinner className="h-6 w-6 text-primary" />
                    </div>
                  </TableCell>
                </TableRow>
              ) : table.getRowModel().rows?.length ? (
                table.getRowModel().rows.map((row) => {
                  const rowId = row.original.id || row.original._id;
                  const isHighlighted =
                    String(rowId) === String(activeHighlightedId);
                  return (
                    <TableRow
                      key={row.id}
                      className={cn(
                        "group border-b border-border/50 transition-all duration-200",
                        isHighlighted
                          ? "bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100/70 border-l-4 border-l-amber-500 font-semibold"
                          : "hover:bg-slate-50/90 dark:hover:bg-slate-900/60"
                      )}
                    >
                      {row.getVisibleCells().map((cell) => (
                        <TableCell
                          key={cell.id}
                          className="py-3.5 px-4 align-middle text-sm font-medium text-center"
                        >
                          <div className="flex items-center justify-center w-full">
                            {flexRender(
                              cell.column.columnDef.cell,
                              cell.getContext()
                            )}
                          </div>
                        </TableCell>
                      ))}
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={tableColumns.length}
                    className="text-center h-48 text-sm text-muted-foreground font-medium"
                  >
                    {t("No data found")}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* PAGINATION */}
      {totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          <div className="flex items-center gap-1.5 flex-wrap justify-center">
            <Button
              variant="outline"
              size="sm"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              className="h-9 w-9 p-0 rounded-xl transition-transform hover:scale-105"
            >
              {rtl ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </Button>

            {paginationRange.map((page, index) => {
              if (page === "...") {
                return (
                  <span
                    key={`dots-${index}`}
                    className="h-9 w-7 flex items-center justify-center text-muted-foreground text-xs font-bold select-none"
                  >
                    ...
                  </span>
                );
              }

              const pageIndex = page - 1;
              const isSelected = currentPage === pageIndex;

              return (
                <Button
                  key={page}
                  variant={isSelected ? "default" : "outline"}
                  size="sm"
                  onClick={() => table.setPageIndex(pageIndex)}
                  className={cn(
                    "h-9 w-9 p-0 rounded-xl font-semibold text-xs transition-all duration-200 hover:scale-105",
                    isSelected &&
                      "bg-gradient-to-br from-slate-950 to-slate-800 text-white shadow-sm"
                  )}
                >
                  {page}
                </Button>
              );
            })}

            <Button
              variant="outline"
              size="sm"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              className="h-9 w-9 p-0 rounded-xl transition-transform hover:scale-105"
            >
              {rtl ? (
                <ChevronLeft className="h-4 w-4" />
              ) : (
                <ChevronRight className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>
      )}

      {/* DELETE DIALOG */}
      <DeleteDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        apiUrl={deleteApiUrl}
        onSuccessKey={queryKey}
        id={deleteWithoutId ? null : deleteId}
      />
    </div>
  );
}
