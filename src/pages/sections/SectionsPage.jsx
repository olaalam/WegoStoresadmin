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
import { Switch } from "@/components/ui/switch";
import { useGet } from "@/hooks/useGet";
import { useMutation } from "@/hooks/useMutation";
import { useI18n } from "@/i18n/I18nProvider";
import { Eye, X, RotateCcw, ExternalLink } from "lucide-react";

const ALL = "__all__";

// الحقول الداخلية اللي مش محتاجين نعرضها لليوزر
const META_KEYS = ["_order", "_section_type", "_settings"];

const IMAGE_KEY_HINT = /(image|img|icon|logo|avatar|photo|banner|thumbnail)/i;
const IMAGE_EXT = /\.(png|jpe?g|gif|webp|svg|avif)(\?.*)?$/i;

const stripMeta = (items) =>
  (Array.isArray(items) ? items : []).map((item) => {
    if (!item || typeof item !== "object") return item;
    const clean = { ...item };
    META_KEYS.forEach((k) => delete clean[k]);
    return clean;
  });

const isUrl = (v) => typeof v === "string" && /^https?:\/\//i.test(v);

const isImageValue = (key, value) =>
  isUrl(value) && (IMAGE_EXT.test(value) || IMAGE_KEY_HINT.test(key));

const getFirstImage = (items) => {
  if (!Array.isArray(items)) return null;
  for (const item of items) {
    if (!item || typeof item !== "object") continue;
    for (const [k, v] of Object.entries(item)) {
      if (!META_KEYS.includes(k) && isImageValue(k, v)) return v;
    }
  }
  return null;
};

// cta_text -> "CTA Text" , theme_variant -> "Theme Variant"
const humanize = (key) =>
  String(key)
    .replace(/^_+/, "")
    .replace(/[_-]+/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .split(" ")
    .filter(Boolean)
    .map((w) =>
      ["cta", "url", "id", "seo", "faq"].includes(w.toLowerCase())
        ? w.toUpperCase()
        : w.charAt(0).toUpperCase() + w.slice(1)
    )
    .join(" ");

const isEmpty = (v) =>
  v === null ||
  v === undefined ||
  v === "" ||
  (Array.isArray(v) && v.length === 0) ||
  (typeof v === "object" && !Array.isArray(v) && Object.keys(v).length === 0);

// ===== عرض قيمة واحدة بشكل مفهوم =====
function ValueView({ fieldKey, value }) {
  const { t } = useI18n();
  if (isEmpty(value)) {
    return <span className="text-muted-foreground">—</span>;
  }

  if (typeof value === "boolean") {
    return (
      <span
        className={`rounded-full px-2 py-0.5 text-xs font-medium ${
          value
            ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
            : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
        }`}
      >
        {value ? t("Yes") : t("No")}
      </span>
    );
  }

  if (isImageValue(fieldKey, value)) {
    return (
      <a href={value} target="_blank" rel="noreferrer">
        <img
          src={value}
          alt={humanize(fieldKey)}
          loading="lazy"
          className="h-24 w-full max-w-xs rounded-md border object-cover"
        />
      </a>
    );
  }

  if (isUrl(value)) {
    return (
      <a
        href={value}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1 break-all text-primary underline-offset-2 hover:underline"
      >
        {t("Open link")}
        <ExternalLink className="h-3 w-3" />
      </a>
    );
  }

  if (Array.isArray(value)) {
    const allPrimitive = value.every((v) => typeof v !== "object");
    if (allPrimitive) {
      return (
        <div className="flex flex-wrap gap-1">
          {value.map((v, i) => (
            <span
              key={i}
              className="rounded-md bg-muted px-2 py-0.5 text-xs text-foreground"
            >
              {String(v)}
            </span>
          ))}
        </div>
      );
    }
    return (
      <div className="space-y-2">
        {value.map((v, i) => (
          <div key={i} className="rounded-lg border bg-background p-2.5">
            <FieldsList data={v} />
          </div>
        ))}
      </div>
    );
  }

  if (typeof value === "object") {
    return <FieldsList data={value} />;
  }

  return (
    <span className="whitespace-pre-wrap break-words text-foreground">
      {String(value)}
    </span>
  );
}

// ===== قائمة حقول (label : value) =====
function FieldsList({ data }) {
  const entries = Object.entries(data ?? {}).filter(
    ([k]) => !META_KEYS.includes(k)
  );
  if (!entries.length) return null;

  return (
    <dl className="space-y-2.5 text-sm">
      {entries.map(([key, value]) => (
        <div key={key} className="grid grid-cols-1 items-start gap-1 sm:grid-cols-3 sm:gap-3">
          <dt className="text-xs font-medium text-muted-foreground">
            {humanize(key)}
          </dt>
          <dd className="col-span-2 min-w-0">
            <ValueView fieldKey={key} value={value} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

// Data is an object for single-content sections and an array for lists.
const toItemList = (data) =>
  Array.isArray(data)
    ? data
    : data && typeof data === "object" && Object.keys(data).length
      ? [data]
      : [];

// ===== محتوى الـ Preview =====
function SectionPreview({ section }) {
  const { t } = useI18n();
  const items = toItemList(section?.data);
  const settings = section?.settings ?? {};

  return (
    <div className="max-h-[70vh] space-y-5 overflow-y-auto pe-1">
      {/* معلومات عامة */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {section?.theme_name && (
          <span className="rounded-md border bg-muted/50 px-2 py-0.5 font-mono text-foreground">
            {t("Theme:")}{" "}{section.theme_name}
          </span>
        )}
        {section?.type && (
          <span className="rounded-md border px-2 py-0.5 font-mono text-muted-foreground">
            {section.type}
          </span>
        )}
        <span className="rounded-md bg-muted px-2 py-0.5 text-muted-foreground">
          {t("Order:")}{" "}{section?.order ?? "—"}
        </span>
        <span
          className={`rounded-full px-2 py-0.5 font-medium ${
            section?.status
              ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
              : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
          }`}
        >
          {section?.status ? t("Active") : t("Inactive")}
        </span>
      </div>

      {/* الإعدادات */}
      {!isEmpty(settings) && (
        <div className="space-y-2">
          <h4 className="text-sm font-semibold text-foreground">{t("Settings")}</h4>
          <div className="rounded-lg border bg-muted/30 p-3">
            <FieldsList data={settings} />
          </div>
        </div>
      )}

      {/* المحتوى */}
      <div className="space-y-2">
        <h4 className="text-sm font-semibold text-foreground">
          {t("Content (")}{items.length} {items.length === 1 ? t("item") : t("items")})
        </h4>

        {items.length === 0 ? (
          <p className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
            {t("No content added yet")}
          </p>
        ) : (
          <div className="space-y-3">
            {items.map((item, idx) => (
              <div key={idx} className="rounded-lg border bg-muted/30 p-3">
                {items.length > 1 && (
                  <p className="mb-2 text-xs font-semibold text-muted-foreground">
                    {t("Item")}{" "}{idx + 1}
                  </p>
                )}
                {item && typeof item === "object" ? (
                  <FieldsList data={item} />
                ) : (
                  <ValueView fieldKey="value" value={item} />
                )}
              </div>
            ))}
          </div>
        )}
      </div>


    </div>
  );
}

export default function Sections() {
  const navigate = useNavigate();
  const { t } = useI18n();

  const [nameInput, setNameInput] = useState("");
  const [appliedName, setAppliedName] = useState("");
  const [statusFilter, setStatusFilter] = useState(ALL);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [previewSection, setPreviewSection] = useState(null);

  const params = {
    page,
    limit,
    ...(appliedName ? { name: appliedName } : {}),
    ...(statusFilter !== ALL ? { status: statusFilter } : {}),
  };

  const { data, isLoading, refetch } = useGet({
    key: ["sections", appliedName, statusFilter, page, limit],
    url: "/sub_admin/sections",
    params,
  });

  const statusMutation = useMutation({
    url: "/sub_admin/sections",
    method: "post",
    invalidateKeys: [["sections"]],
    successMessage: "Status updated successfully",
    errorMessage: "Failed to update status",
  });

  // الـ sections مرتبة بالـ order
  const sections = useMemo(() => {
    const list = data?.data?.sections;
    if (!Array.isArray(list)) return [];
    return [...list].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }, [data]);

  const rawPagination = data?.data?.pagination ?? {};
  const pagination = {
    total: rawPagination.total ?? sections.length,
    page: rawPagination.page ?? page,
    limit: rawPagination.limit ?? limit,
    totalPages: rawPagination.totalPages ?? rawPagination.pages ?? 1,
  };

  const handleEdit = (section) => {
    const identifier = section?.id || section?.name;
    navigate(`/sections/edit/${encodeURIComponent(identifier)}`, {
      state: { section },
    });
  };

  const handleApplyFilters = (e) => {
    e.preventDefault();
    setPage(1);
    setAppliedName(nameInput.trim());
  };

  const handleResetFilters = () => {
    setNameInput("");
    setAppliedName("");
    setStatusFilter(ALL);
    setPage(1);
  };

  const columns = useMemo(
    () => [

      {
        accessorKey: "name",
        header: "Section Name",
        cell: ({ row }) => {
          const { name, type } = row.original;
          return (
            <div className="flex flex-col gap-1">
              <span className="font-mono text-xs font-semibold text-foreground sm:text-sm">
                {name}
              </span>
              {type && type !== name && (
                <span className="w-fit rounded-md border px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                  {type}
                </span>
              )}
            </div>
          );
        },
      },
      {
        id: "itemsCount",
        header: "Items",
        cell: ({ row }) => {
          const items = toItemList(row.original.data);
          return (
            <span className="inline-flex rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-1 font-mono text-xs font-medium text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
              {items.length} {items.length === 1 ? t("item") : t("items")}
            </span>
          );
        },
      },
      {
        accessorKey: "theme_name",
        header: "Theme",
        cell: ({ row }) => {
          const themeName = row.original.theme_name;
          if (!themeName) {
            return <span className="text-xs text-muted-foreground">—</span>;
          }
          return (
            <span className="inline-flex rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 font-mono text-xs font-medium text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
              {themeName}
            </span>
          );
        },
      },

      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => {
          const isActive = Boolean(row.original.status);
          return (
            <div className="flex items-center justify-center gap-2">
              <Switch
                checked={isActive}
                disabled={statusMutation.isPending}
                onCheckedChange={(checked) => {
                  if (!row.original.name) return;
                  statusMutation.mutate({
                    name: row.original.name,
                    status: checked,
                  });
                }}
              />
              <span
                className={`text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                  isActive
                    ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {t(isActive ? "Active" : "Inactive")}
              </span>
            </div>
          );
        },
      },
    ],
    [statusMutation, t]
  );

  const filterSlot = (
    <form
      onSubmit={handleApplyFilters}
      className="grid w-full grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-[minmax(240px,1fr)_170px_auto_auto_auto] lg:items-center"
    >
      <Input
        value={nameInput}
        onChange={(e) => setNameInput(e.target.value)}
        placeholder={t("Exact section name (e.g. hero_banner)...")}
        className="h-9 w-full rounded-lg bg-background"
      />

      <Select
        value={statusFilter}
        onValueChange={(val) => {
          setPage(1);
          setStatusFilter(val);
        }}
      >
        <SelectTrigger className="h-9 w-full rounded-lg bg-background">
          <SelectValue placeholder={t("All statuses")} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{t("All statuses")}</SelectItem>
          <SelectItem value="true">{t("Active")}</SelectItem>
          <SelectItem value="false">{t("Inactive")}</SelectItem>
        </SelectContent>
      </Select>

      <Button type="submit" size="sm" className="h-9 rounded-lg px-4 shadow-sm">
        {t("Apply")}
      </Button>

      {(appliedName || statusFilter !== ALL) && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleResetFilters}
          className="h-9 gap-1 rounded-lg text-muted-foreground"
        >
          <X className="h-3.5 w-3.5" />
          {t("Reset")}
        </Button>
      )}

      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => refetch()}
        className="h-9 gap-1.5 rounded-lg lg:col-start-5 lg:justify-self-end"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        {t("Refresh")}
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
        onEdit={handleEdit}
        filterSlot={filterSlot}
        hideSearch
        customActions={(row) => (
          <Button
            variant="ghost"
            size="icon"
            title="Preview"
            onClick={() => setPreviewSection(row)}
            className="h-8 w-8 rounded-lg text-muted-foreground transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            <Eye className="h-4 w-4" />
          </Button>
        )}
      />

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-muted-foreground flex-wrap gap-2">
          <span>
            {t("Page")}{" "}{pagination.page}{" "}{t("of")}{" "}{pagination.totalPages} ({pagination.total}{" "}{t("total)")}
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={pagination.page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              {t("Previous")}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() =>
                setPage((p) => Math.min(pagination.totalPages, p + 1))
              }
            >
              {t("Next")}
            </Button>
          </div>
        </div>
      )}

      <Dialog
        open={!!previewSection}
        onOpenChange={(open) => !open && setPreviewSection(null)}
      >
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle className="text-base">
              {previewSection ? humanize(previewSection.name) : ""}{" "}{t("Preview")}
            </DialogTitle>
          </DialogHeader>
          {previewSection && <SectionPreview section={previewSection} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}