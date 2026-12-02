import { useMemo, useState } from "react";
import { Loader2, Search, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useGet } from "@/hooks/useGet";
import { useMutation } from "@/hooks/useMutation";
import { useI18n } from "@/i18n/I18nProvider";

const RESOURCE_CONFIG = {
  discounts: {
    label: "Discount",
    idField: "discount_id",
    listKey: "discounts",
    listUrl: "/sub_admin/discounts/select",
    singular: "discount",
  },
  flash_discounts: {
    label: "Flash discount",
    idField: "flash_discount_id",
    listKey: "flashDiscounts",
    listUrl: "/sub_admin/flash_discounts/select",
    singular: "flash discount",
  },
  taxes: {
    label: "Tax",
    idField: "tax_id",
    listKey: "taxes",
    listUrl: "/sub_admin/taxes/select",
    singular: "tax",
  },
};

const TARGET_CONFIG = {
  products: {
    label: "Products",
    listKey: "products",
    listUrl: "/sub_admin/products/select",
    idsField: "product_ids",
  },
  categories: {
    label: "Categories",
    listKey: "categories",
    listUrl: "/sub_admin/categories/select",
    idsField: "category_ids",
  },
};
const EMPTY_OPTIONS = [];

export default function BulkApply() {
  const { language, t } = useI18n();
  const [resource, setResource] = useState("discounts");
  const [target, setTarget] = useState("products");
  const [resourceId, setResourceId] = useState("");
  const [selectedIds, setSelectedIds] = useState([]);
  const [search, setSearch] = useState("");

  const currentResource = RESOURCE_CONFIG[resource];
  const currentTarget = TARGET_CONFIG[target];
  const { data: resourceData, isLoading: resourceLoading, isError: resourceError } = useGet({
    key: ["bulk-apply-options", resource, language],
    url: currentResource.listUrl,
    params: { lang: language },
  });
  const { data: targetData, isLoading: targetLoading, isError: targetError } = useGet({
    key: ["bulk-apply-targets", target, language],
    url: currentTarget.listUrl,
    params: { lang: language },
  });

  const options = resourceData?.data?.[currentResource.listKey] || EMPTY_OPTIONS;
  const targets = targetData?.data?.[currentTarget.listKey] || EMPTY_OPTIONS;
  const filteredTargets = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    if (!query) return targets;
    return targets.filter((item) =>
      String(item.name || "").toLocaleLowerCase().includes(query)
    );
  }, [search, targets]);

  const applyMutation = useMutation({
    url: `/sub_admin/${resource}/${target === "products" ? "apply-products" : "apply-categories"}`,
    method: "post",
    invalidateKeys: [["products"], ["discounts"], ["flash-discounts"], ["taxes"]],
    errorMessage: "Could not apply the selected change",
  });

  const toggleTarget = (id) => {
    setSelectedIds((current) =>
      current.includes(id)
        ? current.filter((selectedId) => selectedId !== id)
        : [...current, id]
    );
  };

  const allVisibleSelected =
    filteredTargets.length > 0 &&
    filteredTargets.every((item) => selectedIds.includes(item.id));

  const toggleVisibleTargets = () => {
    if (allVisibleSelected) {
      const visibleIds = new Set(filteredTargets.map((item) => item.id));
      setSelectedIds((current) => current.filter((id) => !visibleIds.has(id)));
    } else {
      setSelectedIds((current) => [
        ...new Set([...current, ...filteredTargets.map((item) => item.id)]),
      ]);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!resourceId || selectedIds.length === 0) return;
    applyMutation.mutate({
      [currentResource.idField]: resourceId,
      [currentTarget.idsField]: selectedIds,
    });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-muted p-3 text-foreground">
          <Sparkles className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-gradient text-2xl font-bold tracking-tight">{t("Bulk apply")}</h1>
          <p className="text-sm text-muted-foreground">
            {t("Apply a discount, flash discount, or tax to selected products or categories.")}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>{t("Choose what to apply")}</CardTitle>
            <CardDescription>
              {t("Applying to categories also covers products in their subcategories.")}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>{t("Change type")}</Label>
              <Select
                value={resource}
                onValueChange={(value) => {
                  setResource(value);
                  setResourceId("");
                  setSelectedIds([]);
                }}
                disabled={applyMutation.isPending}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(RESOURCE_CONFIG).map(([value, config]) => (
                    <SelectItem key={value} value={value}>
                      {t(config.label)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t("Apply to")}</Label>
              <Select
                value={target}
                onValueChange={(value) => {
                  setTarget(value);
                  setSelectedIds([]);
                }}
                disabled={applyMutation.isPending}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(TARGET_CONFIG).map(([value, config]) => (
                    <SelectItem key={value} value={value}>
                      {t(config.label)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="bulk-resource">{t(currentResource.label)}</Label>
              {resourceError ? (
                <p className="text-sm text-destructive">
                  {t("Could not load available options. Refresh the page to try again.")}
                </p>
              ) : (
                <Select value={resourceId} onValueChange={setResourceId} disabled={resourceLoading}>
                  <SelectTrigger id="bulk-resource">
                    <SelectValue
                      placeholder={
                        resourceLoading
                          ? t("Loading options...")
                          : t("Choose an option")
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {options.map((option) => (
                      <SelectItem key={option.id} value={option.id}>
                        {option.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle>{t("Select {target}", { target: t(currentTarget.label).toLocaleLowerCase() })}</CardTitle>
                <CardDescription>
                  {t("{count} selected", { count: selectedIds.length })}
                </CardDescription>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={toggleVisibleTargets}
                disabled={targetLoading || filteredTargets.length === 0}
              >
                {allVisibleSelected ? t("Deselect visible") : t("Select visible")}
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground rtl:left-auto rtl:right-3" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t("Search {target}...", { target: t(currentTarget.label).toLocaleLowerCase() })}
                className="pl-9 rtl:pl-3 rtl:pr-9"
              />
            </div>
            {targetError ? (
              <p className="text-sm text-destructive">
                {t("Could not load the selection list. Refresh the page to try again.")}
              </p>
            ) : targetLoading ? (
              <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                {t("Loading selection list...")}
              </div>
            ) : filteredTargets.length === 0 ? (
              <p className="rounded-lg bg-muted/50 p-4 text-sm text-muted-foreground">
                {t("No matching items found.")}
              </p>
            ) : (
              <div className="max-h-80 space-y-1 overflow-y-auto rounded-lg border p-2">
                {filteredTargets.map((item) => (
                  <label
                    key={item.id}
                    className="flex cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-sm hover:bg-muted"
                  >
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(item.id)}
                      onChange={() => toggleTarget(item.id)}
                      className="h-4 w-4 accent-zinc-900"
                    />
                    <span>{item.name}</span>
                  </label>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button
            type="submit"
            disabled={
              !resourceId ||
              selectedIds.length === 0 ||
              resourceLoading ||
              targetLoading ||
              applyMutation.isPending
            }
          >
            {applyMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {t("Apply to {count} selected", { count: selectedIds.length })}
          </Button>
        </div>
      </form>
    </div>
  );
}
