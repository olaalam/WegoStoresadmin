import { useState } from "react";
import { Loader2, Palette, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useGet } from "@/hooks/useGet";
import { useMutation } from "@/hooks/useMutation";
import { useI18n } from "@/i18n/I18nProvider";

function ColorValueDialog({ open, onOpenChange, value, onSaved }) {
  const { t, language } = useI18n();
  const [form, setForm] = useState(() => ({
    ar: value?.names?.ar ?? value?.name ?? "",
    en: value?.names?.en ?? "",
    value: value?.value ?? "",
  }));

  const mutation = useMutation({
    url: value
      ? `/sub_admin/attributes/color/values/${value.id}`
      : "/sub_admin/attributes/color/values",
    method: value ? "put" : "post",
    invalidateKeys: [["color-attribute", language]],
    successMessage: value
      ? "Color value updated successfully"
      : "Color value added successfully",
    errorMessage: "Could not save color value",
    onSuccess: () => {
      onOpenChange(false);
      onSaved?.();
    },
  });

  const handleSubmit = (event) => {
    event.preventDefault();
    const name = {
      ar: form.ar.trim(),
      ...(form.en.trim() ? { en: form.en.trim() } : {}),
    };
    if (!name.ar) {
      toast.error(t("Arabic color name is required"));
      return;
    }
    mutation.mutate({
      name,
      value: form.value.trim() || null,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{value ? t("Edit color value") : t("Add color value")}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="color-name-ar">{t("Arabic name *")}</Label>
            <Input
              id="color-name-ar"
              value={form.ar}
              onChange={(event) =>
                setForm((current) => ({ ...current, ar: event.target.value }))
              }
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="color-name-en">{t("English name")}</Label>
            <Input
              id="color-name-en"
              value={form.en}
              onChange={(event) =>
                setForm((current) => ({ ...current, en: event.target.value }))
              }
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="color-code">{t("Color code")}</Label>
            <div className="flex gap-2">
              <Input
                id="color-code"
                value={form.value}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    value: event.target.value,
                  }))
                }
                placeholder="#5B82F6"
              />
              {form.value && (
                <span
                  className="h-10 w-10 shrink-0 rounded-md border"
                  style={{ backgroundColor: form.value }}
                  aria-label={t("Color preview")}
                />
              )}
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {t("Cancel")}
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending && (
                <Loader2 className="me-2 h-4 w-4 animate-spin" />
              )}
              {t("Save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function ColorValues() {
  const { t, language } = useI18n();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingValue, setEditingValue] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);

  const { data, isLoading, isError, refetch } = useGet({
    key: ["color-attribute", language],
    url: "/sub_admin/attributes/color",
    params: { lang: language },
  });
  const attribute = data?.data?.attribute;
  const values = attribute?.values ?? [];

  const deleteMutation = useMutation({
    url: (id) => `/sub_admin/attributes/color/values/${id}`,
    method: "delete",
    invalidateKeys: [["color-attribute", language]],
    successMessage: "Color value deleted successfully",
    errorMessage: "Could not delete color value",
  });

  const bulkDeleteMutation = useMutation({
    url: "/sub_admin/attributes/color/values/bulk-delete",
    method: "delete",
    invalidateKeys: [["color-attribute", language]],
    successMessage: "Color values deleted successfully",
    errorMessage: "Could not delete color values",
    onSuccess: () => setSelectedIds([]),
  });

  const selectedCount = selectedIds.length;
  const allSelected = values.length > 0 && selectedCount === values.length;

  const toggleAll = () =>
    setSelectedIds(allSelected ? [] : values.map(({ id }) => id));

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (isError || !attribute) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
          <p className="text-sm text-destructive">
            {t("Could not load the Color attribute.")}
          </p>
          <Button variant="outline" onClick={() => refetch()}>
            {t("Try again")}
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-muted p-3">
            <Palette className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              {attribute.name}
            </h1>
            <p className="text-sm text-muted-foreground">
              {t("Manage color names and their color codes.")}
            </p>
          </div>
        </div>
        <Button
          onClick={() => {
            setEditingValue(null);
            setDialogOpen(true);
          }}
        >
          <Plus className="me-2 h-4 w-4" />
          {t("Add color")}
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t("Color values")}</CardTitle>
          <CardDescription>
            {values.length}{" "}{t("value")}{values.length === 1 ? "" : "s"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {selectedCount > 0 && (
            <div className="flex items-center justify-between rounded-lg border bg-muted/40 p-3 flex-wrap gap-2">
              <span className="text-sm font-medium">
                {selectedCount}{" "}{t("selected")}
              </span>
              <Button
                variant="destructive"
                size="sm"
                disabled={bulkDeleteMutation.isPending}
                onClick={() => bulkDeleteMutation.mutate({ ids: selectedIds })}
              >
                <Trash2 className="me-2 h-4 w-4" />
                {t("Delete selected")}
              </Button>
            </div>
          )}
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr className="border-b">
                  <th className="w-12 p-3 text-start">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleAll}
                      aria-label={t("Select all color values")}
                    />
                  </th>
                  <th className="p-3 text-start">{t("Name")}</th>
                  <th className="p-3 text-start">{t("Code")}</th>
                  <th className="w-28 p-3 text-end">{t("Actions")}</th>
                </tr>
              </thead>
              <tbody>
                {values.map((item) => (
                  <tr key={item.id} className="border-b last:border-0">
                    <td className="p-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(item.id)}
                        onChange={(event) =>
                          setSelectedIds((current) =>
                            event.target.checked
                              ? [...current, item.id]
                              : current.filter((id) => id !== item.id)
                          )
                        }
                        aria-label={t("Select {v1}", { v1: item.name })}
                      />
                    </td>
                    <td className="p-3">
                      <div className="font-medium">{item.name}</div>
                      {item.names?.en && item.names.en !== item.name && (
                        <div className="text-xs text-muted-foreground">
                          {item.names.en}
                        </div>
                      )}
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-2 font-mono text-xs">
                        {item.value && (
                          <span
                            className="h-5 w-5 rounded border"
                            style={{ backgroundColor: item.value }}
                          />
                        )}
                        {item.value || "—"}
                      </div>
                    </td>
                    <td className="p-3">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setEditingValue(item);
                            setDialogOpen(true);
                          }}
                          aria-label={t("Edit {name}", { name: item.name })}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          disabled={deleteMutation.isPending}
                          onClick={() => deleteMutation.mutate(item.id)}
                          aria-label={t("Delete {name}", { name: item.name })}
                          className="text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {values.length === 0 && (
                  <tr>
                    <td
                      colSpan={4}
                      className="p-10 text-center text-muted-foreground"
                    >
                      {t("No color values found.")}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {dialogOpen && (
        <ColorValueDialog
          open
          onOpenChange={setDialogOpen}
          value={editingValue}
        />
      )}
    </div>
  );
}
